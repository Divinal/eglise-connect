import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminAccueilPage from "@/pages/AdminAccueilPage";
import AdminDashboard from "@/pages/AdminDashboard";
import BlogArticlePage from "@/pages/BlogArticlePage";
import Index from "@/pages/Index";

type Ligne = Record<string, unknown>;
const base = vi.hoisted(() => ({ lignes: [] as Record<string, unknown>[], enPanne: false, refus: false, photosSupprimees: [] as string[] }));

// Petite base de données en mémoire qui imite les appels Supabase utilisés
vi.mock("@/integrations/supabase/client", () => {
  const from = () => {
    const filtres: ((l: Ligne) => boolean)[] = [];
    const tris: { col: string; asc: boolean }[] = [];
    let max = Infinity;
    let action: "select" | "insert" | "update" | "delete" = "select";
    let valeurs: Ligne = {};
    const executer = () => {
      if (base.enPanne) return { data: null, error: { message: "panne" } };
      if (action !== "select" && base.refus) return { data: [], error: null };
      if (action === "insert") {
        const ligne = { id: `n${base.lignes.length}`, created_at: "z", ...valeurs };
        base.lignes.push(ligne);
        return { data: [ligne], error: null };
      }
      const trouves = base.lignes.filter(l => filtres.every(f => f(l)));
      if (action === "update") trouves.forEach(l => Object.assign(l, valeurs));
      if (action === "delete") base.lignes = base.lignes.filter(l => !trouves.includes(l));
      const tries = [...trouves].sort((a, b) => {
        for (const { col, asc } of tris) {
          const [x, y] = [a[col] as string, b[col] as string];
          if (x !== y) return (x < y ? -1 : 1) * (asc ? 1 : -1);
        }
        return 0;
      });
      return { data: tries.slice(0, max).map(l => ({ ...l })), error: null };
    };
    const q = {
      select: () => q,
      insert: (v: Ligne) => { action = "insert"; valeurs = v; return q; },
      update: (v: Ligne) => { action = "update"; valeurs = v; return q; },
      delete: () => { action = "delete"; return q; },
      eq: (c: string, v: unknown) => { filtres.push(l => l[c] === v); return q; },
      neq: (c: string, v: unknown) => { filtres.push(l => l[c] !== v); return q; },
      order: (col: string, o?: { ascending: boolean }) => { tris.push({ col, asc: o?.ascending ?? true }); return q; },
      limit: (n: number) => { max = n; return q; },
      then: (ok: (r: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve(executer()).then(ok, ko),
    };
    return q;
  };
  const storage = { from: () => ({ remove: async (chemins: string[]) => { base.photosSupprimees.push(...chemins); } }) };
  return { supabase: { from, storage } };
});

const auth = vi.hoisted(() => ({
  user: { id: "u" }, roles: [{ role: "admin_general" }], loading: false, isAdminGeneral: true,
  hasRole: (role: string): boolean => auth.isAdminGeneral || auth.roles.some(r => r.role === role),
}));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => auth }));
const connecter = (role: string) => { auth.roles = [{ role }]; auth.isAdminGeneral = role === "admin_general"; };
vi.mock("@/components/Navbar", () => ({ default: () => null }));
vi.mock("@/components/EECChatWidget", () => ({ default: () => null }));

const ligne = (id: string, section: string, titre: string, ordre: number, plus: Ligne = {}): Ligne => ({
  id, section, titre, ordre, texte: null, sous_titre: null, texte_2: null, image_url: null, categorie: null,
  auteur: null, annee: null, date_publication: "2026-01-01", created_at: id, ...plus,
});

const afficher = (page: React.ReactElement, chemin = "/", route = "/") => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })}>
    <MemoryRouter initialEntries={[chemin]}><Routes><Route path={route} element={page} /></Routes></MemoryRouter>
  </QueryClientProvider>);

const titres = (section: string) => base.lignes.filter(l => l.section === section)
  .sort((a, b) => (a.ordre as number) - (b.ordre as number)).map(l => l.titre);

beforeEach(() => {
  connecter("admin_general");
  base.enPanne = false;
  base.refus = false;
  base.photosSupprimees = [];
  base.lignes = [
    ligne("p", "president", "Mot du Président test", 0, { texte: "Bienvenue" }),
    ligne("d", "decouverte", "Découverte test", 0),
    ligne("b", "bureau", "Bureau test", 0),
    ligne("t1", "ticker", "Annonce A", 1),
    ligne("t2", "ticker", "Annonce B", 2),
    ligne("s1", "station", "Kolo", 1, { image_url: "https://x/storage/v1/object/public/media/accueil/kolo.jpg" }),
    ligne("s2", "station", "Ngouedi", 2, { image_url: "/images/images/ngouedi.jpg" }),
    ...[1, 2, 3, 4].map(n => ligne(`a${n}`, "actualite", `Actu ${n}`, 0, { date_publication: `2026-0${n}-01`, texte: `Texte ${n}` })),
  ];
  window.IntersectionObserver = class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

describe("Accueil", () => {
  it("affiche le contenu de la base et seulement les 3 actualités les plus récentes", async () => {
    afficher(<Index />);
    expect(await screen.findByText("Mot du Président test")).toBeInTheDocument();
    expect((await screen.findAllByText(/^Actu \d$/)).map(e => e.textContent)).toEqual(["Actu 4", "Actu 3", "Actu 2"]);
    expect(screen.getAllByText(/Annonce A.*Annonce B/).length).toBe(2);
  });

  it("affiche le contenu de secours si la base est injoignable", async () => {
    base.enPanne = true;
    afficher(<Index />);
    expect(await screen.findByText("Mot de bienvenue par le Président")).toBeInTheDocument();
  });

  it("ouvre une actualité", async () => {
    afficher(<BlogArticlePage />, "/blog/a2", "/blog/:id");
    expect(await screen.findByRole("heading", { name: "Actu 2" })).toBeInTheDocument();
  });
});

describe("Admin de l'accueil", () => {
  const ouvrir = async (onglet: string) => {
    afficher(<AdminAccueilPage />);
    await screen.findByDisplayValue("Mot du Président test");
    fireEvent.click(screen.getByRole("button", { name: onglet }));
  };

  it("s'ouvre pour le gestionnaire du site, qui ne voit que cette carte au tableau de bord", async () => {
    connecter("gestionnaire_site");
    const { unmount } = afficher(<AdminDashboard />);
    expect(screen.getByRole("button", { name: /Page d'accueil/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Utilisateurs/ })).not.toBeInTheDocument();
    unmount();
    afficher(<AdminAccueilPage />);
    expect(await screen.findByDisplayValue("Mot du Président test")).toBeInTheDocument();
  });

  it("reste fermée aux autres rôles", async () => {
    connecter("admin_boutique");
    afficher(<AdminAccueilPage />, "/admin/accueil", "/admin/accueil");
    await waitFor(() => expect(screen.queryByText("Page d'accueil")).not.toBeInTheDocument());
  });

  it("modifie le mot du Président", async () => {
    await ouvrir("Mot du Président");
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Nouveau message" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(base.lignes.find(l => l.id === "p")!.texte).toBe("Nouveau message"));
  });

  it("ajoute une annonce à la fin de la bande passante, visible aussitôt", async () => {
    await ouvrir("Bande passante");
    fireEvent.click(screen.getByRole("button", { name: "Ajouter une annonce" }));
    fireEvent.change(screen.getByLabelText("Annonce"), { target: { value: "Annonce C" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    expect((await screen.findAllByText(/Annonce B.*Annonce C/)).length).toBe(2);
    expect(titres("ticker")).toEqual(["Annonce A", "Annonce B", "Annonce C"]);
  });

  it("change l'ordre avec les flèches", async () => {
    await ouvrir("Bande passante");
    fireEvent.click(screen.getByRole("button", { name: "Descendre Annonce A" }));
    await waitFor(() => expect(titres("ticker")).toEqual(["Annonce B", "Annonce A"]));
  });

  it("supprime une station et sa photo envoyée, mais jamais une image d'origine du site", async () => {
    await ouvrir("Stations");
    const supprimer = async (nom: string) => {
      const carte = screen.getByText(nom).parentElement!.parentElement!;
      const bouton = within(carte).getByRole("button", { name: "Supprimer" });
      await waitFor(() => expect(bouton).toBeEnabled());
      fireEvent.click(bouton);
      await waitFor(() => expect(screen.queryByText(nom)).not.toBeInTheDocument());
    };
    await supprimer("Kolo");
    await supprimer("Ngouedi");
    expect(titres("station")).toEqual([]);
    expect(base.photosSupprimees).toEqual(["accueil/kolo.jpg"]);
  });

  it("garde le formulaire et la photo si les droits sont refusés", async () => {
    base.refus = true;
    await ouvrir("Stations");
    fireEvent.click(screen.getAllByRole("button", { name: "Modifier" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Retirer la photo" }));
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Enregistrer" })).toBeEnabled());
    expect(screen.getByLabelText("Nom du lieu")).toHaveValue("Kolo");
    expect(base.photosSupprimees).toEqual([]);
  });
});
