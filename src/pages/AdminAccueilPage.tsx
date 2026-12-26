import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, ImagePlus, Pencil, Plus, Save, Trash2 } from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import {
  ACCUEIL_KEY, accueilTable, formatDate, useAccueilBlocs, useActualites,
  type AccueilContenu, type AccueilSection,
} from "@/hooks/useAccueil";
import { envoyerPhoto, supprimerPhoto } from "@/lib/photoAccueil";

type NomChamp = "titre" | "annee" | "categorie" | "auteur" | "date_publication" | "texte" | "sous_titre" | "texte_2";
interface Champ { nom: NomChamp; label: string; type?: "texte" | "long" | "date"; exemple?: string }
interface Config {
  section: AccueilSection;
  titre: string;
  aide: string;
  /** Un seul bloc sur le site : on le modifie, sans en ajouter ni en supprimer. */
  unique?: boolean;
  /** L'admin choisit l'ordre d'affichage avec les flèches. */
  ordonnable?: boolean;
  photo?: boolean;
  ajouter?: string;
  champs: Champ[];
}

const CONFIGS: Record<AccueilSection, Config> = {
  president: {
    section: "president", titre: "Mot du Président", unique: true, photo: true,
    aide: "Le message de bienvenue et la photo du Président, en haut de la page d'accueil.",
    champs: [
      { nom: "titre", label: "Titre" },
      { nom: "texte", label: "Message", type: "long" },
      { nom: "sous_titre", label: "Deuxième titre" },
      { nom: "texte_2", label: "Suite du message", type: "long" },
    ],
  },
  actualite: {
    section: "actualite", titre: "Actualités (blog)", photo: true, ajouter: "Ajouter une actualité",
    aide: "Toutes les actualités apparaissent dans le blog. Les 3 plus récentes s'affichent aussi à l'accueil.",
    champs: [
      { nom: "titre", label: "Titre", exemple: "Ex. : Conférence annuelle des jeunes" },
      { nom: "date_publication", label: "Date", type: "date" },
      { nom: "categorie", label: "Catégorie", exemple: "Ex. : Jeunesse, Mission, Santé" },
      { nom: "auteur", label: "Auteur", exemple: "Ex. : Rédaction EEC" },
      { nom: "texte", label: "Texte de l'article", type: "long" },
    ],
  },
  decouverte: {
    section: "decouverte", titre: "Texte de présentation", unique: true,
    aide: "Le texte « A la découverte de l'EEC ».",
    champs: [{ nom: "titre", label: "Titre" }, { nom: "texte", label: "Texte", type: "long" }],
  },
  bureau: {
    section: "bureau", titre: "Grande photo du Bureau synodal", unique: true, photo: true,
    aide: "La grande photo placée sous le texte de présentation, avec sa légende.",
    champs: [{ nom: "titre", label: "Titre de la photo" }, { nom: "texte", label: "Légende", type: "long" }],
  },
  station: {
    section: "station", titre: "Stations missionnaires et archives", photo: true, ordonnable: true, ajouter: "Ajouter une station",
    aide: "Les 3 premières s'affichent à l'accueil, les autres avec « Voir plus ».",
    champs: [
      { nom: "titre", label: "Nom du lieu", exemple: "Ex. : Ngouedi" },
      { nom: "texte", label: "Description", type: "long" },
    ],
  },
  evenement: {
    section: "evenement", titre: "Grands événements", photo: true, ordonnable: true, ajouter: "Ajouter un événement",
    aide: "Les 3 premiers s'affichent à l'accueil, les autres avec « Voir plus ».",
    champs: [
      { nom: "titre", label: "Titre", exemple: "Ex. : Le Centenaire de l'EEC" },
      { nom: "annee", label: "Année", exemple: "Ex. : 1909 – 2009" },
      { nom: "texte", label: "Description", type: "long" },
    ],
  },
  ticker: {
    section: "ticker", titre: "Bande passante", ordonnable: true, ajouter: "Ajouter une annonce",
    aide: "Les annonces qui défilent en haut de toutes les pages du site.",
    champs: [{ nom: "titre", label: "Annonce", exemple: "Ex. : 📢 Culte spécial dimanche à 9h00" }],
  },
};

const ONGLETS: { label: string; sections: AccueilSection[] }[] = [
  { label: "Mot du Président", sections: ["president"] },
  { label: "Actualités", sections: ["actualite"] },
  { label: "À la découverte", sections: ["decouverte", "bureau"] },
  { label: "Stations", sections: ["station"] },
  { label: "Événements", sections: ["evenement"] },
  { label: "Bande passante", sections: ["ticker"] },
];

const aujourdhui = () => new Date().toLocaleDateString("en-CA"); // AAAA-MM-JJ

const messageErreur = (e: unknown) =>
  (e as { message?: string })?.message || "Vérifiez votre connexion internet puis réessayez.";

/** Une écriture refusée par les droits Supabase ne renvoie aucune ligne, sans erreur. */
const verifier = ({ data, error }: { data: unknown[] | null; error: unknown }) => {
  if (error) throw error;
  if (!data?.length) throw new Error("Vous n'avez pas les droits pour faire ce changement.");
};

const Formulaire = ({ config, element, ordreSuivant, onFini, onAnnuler }: {
  config: Config;
  element: AccueilContenu | null;
  ordreSuivant: number;
  onFini: () => Promise<void>;
  onAnnuler?: () => void;
}) => {
  const { toast } = useToast();
  const [valeurs, setValeurs] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.champs.map(c => [c.nom, element?.[c.nom] ?? (c.type === "date" ? aujourdhui() : "")])));
  const [photo, setPhoto] = useState<File | null>(null);
  const [apercu, setApercu] = useState<string | null>(element?.image_url ?? null);
  const [enCours, setEnCours] = useState(false);
  const inputPhoto = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (apercu?.startsWith("blob:")) URL.revokeObjectURL(apercu); }, [apercu]);

  const choisirPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = e.target.files?.[0];
    e.target.value = "";
    if (!fichier) return;
    setPhoto(fichier);
    setApercu(URL.createObjectURL(fichier));
  };

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valeurs.titre.trim()) {
      toast({ title: `Remplissez la case « ${config.champs[0].label} »`, variant: "destructive" });
      return;
    }
    setEnCours(true);
    let nouvellePhoto: string | null = null;
    try {
      if (photo) nouvellePhoto = await envoyerPhoto(photo);
      const donnees: Record<string, string | number | null> = Object.fromEntries(
        config.champs.map(c => [c.nom, valeurs[c.nom].trim() || (c.type === "date" ? aujourdhui() : null)]));
      if (config.photo) donnees.image_url = nouvellePhoto ?? (apercu ? element?.image_url ?? null : null);

      verifier(element
        ? await accueilTable().update(donnees).eq("id", element.id).select("id")
        : await accueilTable().insert({ ...donnees, section: config.section, ordre: ordreSuivant }).select("id"));
    } catch (erreur) {
      await supprimerPhoto(nouvellePhoto);
      toast({ title: "Le changement n'a pas été enregistré", description: messageErreur(erreur), variant: "destructive" });
      setEnCours(false);
      return;
    }
    // L'ancienne photo n'est effacée qu'une fois le changement enregistré
    if (config.photo && element?.image_url && (nouvellePhoto || !apercu)) await supprimerPhoto(element.image_url);
    toast({ title: "C'est enregistré !", description: "Le changement est visible sur le site." });
    await onFini();
    setPhoto(null);
    setEnCours(false);
  };

  return (
    <form onSubmit={enregistrer} className="bg-muted/40 border border-border rounded-xl p-5 space-y-4">
      {config.champs.map(c => {
        const id = `${config.section}-${c.nom}`;
        const props = {
          id,
          value: valeurs[c.nom],
          placeholder: c.exemple,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValeurs(v => ({ ...v, [c.nom]: e.target.value })),
        };
        return (
          <div key={c.nom} className="space-y-1.5">
            <Label htmlFor={id}>{c.label}</Label>
            {c.type === "long" ? <Textarea rows={6} {...props} /> : <Input type={c.type === "date" ? "date" : "text"} {...props} />}
          </div>
        );
      })}

      {config.photo && (
        <div className="space-y-2">
          <Label>Photo</Label>
          {apercu && <img src={apercu} alt="Aperçu de la photo" className="w-full max-h-64 object-contain rounded-lg border border-border bg-muted" />}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => inputPhoto.current?.click()} className="gap-2">
              <ImagePlus className="h-4 w-4" /> {apercu ? "Changer la photo" : "Choisir une photo"}
            </Button>
            {apercu && (
              <Button type="button" variant="ghost" onClick={() => { setPhoto(null); setApercu(null); }} className="gap-2 text-destructive">
                <Trash2 className="h-4 w-4" /> Retirer la photo
              </Button>
            )}
          </div>
          <input ref={inputPhoto} type="file" accept="image/*" aria-label="Photo" onChange={choisirPhoto} className="hidden" />
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-2">
        <Button type="submit" disabled={enCours} className="gap-2">
          <Save className="h-4 w-4" /> {enCours ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {onAnnuler && <Button type="button" variant="outline" onClick={onAnnuler} disabled={enCours}>Annuler</Button>}
      </div>
    </form>
  );
};

const SectionManager = ({ config, elements }: { config: Config; elements: AccueilContenu[] }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  /** id de l'élément modifié, "nouveau" pour un ajout, null si le formulaire est fermé */
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);

  const rafraichir = () => queryClient.invalidateQueries({ queryKey: ACCUEIL_KEY });
  const fini = async () => { await rafraichir(); setOuvert(null); };
  const ordreSuivant = Math.max(0, ...elements.map(e => e.ordre)) + 1;

  const executer = async (action: () => Promise<void>) => {
    setOccupe(true);
    try {
      await action();
    } catch (erreur) {
      toast({ title: "Le changement n'a pas été enregistré", description: messageErreur(erreur), variant: "destructive" });
    }
    await rafraichir();
    setOccupe(false);
  };

  const supprimer = (el: AccueilContenu) => {
    if (!window.confirm(`Supprimer « ${el.titre} » du site ? Cette action est définitive.`)) return;
    executer(async () => {
      verifier(await accueilTable().delete().eq("id", el.id).select("id"));
      await supprimerPhoto(el.image_url);
      toast({ title: "Supprimé du site" });
    });
  };

  const deplacer = (index: number, sens: -1 | 1) => executer(async () => {
    const liste = [...elements];
    [liste[index], liste[index + sens]] = [liste[index + sens], liste[index]];
    const changes = liste.map((el, i) => ({ el, ordre: i + 1 })).filter(({ el, ordre }) => el.ordre !== ordre);
    const resultats = await Promise.all(changes.map(({ el, ordre }) => accueilTable().update({ ordre }).eq("id", el.id).select("id")));
    resultats.forEach(verifier);
  });

  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="font-semibold text-lg">{config.titre}</h2>
          <p className="text-sm text-muted-foreground">{config.aide}</p>
        </div>
        {config.ajouter && ouvert !== "nouveau" && (
          <Button onClick={() => setOuvert("nouveau")} className="gap-2"><Plus className="h-4 w-4" /> {config.ajouter}</Button>
        )}
      </div>

      {config.unique ? (
        <Formulaire key={elements[0]?.id ?? "nouveau"} config={config} element={elements[0] ?? null} ordreSuivant={0} onFini={fini} />
      ) : (
        <div className="space-y-3">
          {ouvert === "nouveau" && (
            <Formulaire config={config} element={null} ordreSuivant={ordreSuivant} onFini={fini} onAnnuler={() => setOuvert(null)} />
          )}
          {elements.length === 0 && ouvert !== "nouveau" && (
            <p className="text-sm text-muted-foreground py-8 text-center">Rien pour le moment.</p>
          )}
          {elements.map((el, i) => ouvert === el.id ? (
            <Formulaire key={el.id} config={config} element={el} ordreSuivant={el.ordre} onFini={fini} onAnnuler={() => setOuvert(null)} />
          ) : (
            <div key={el.id} className="flex flex-wrap sm:flex-nowrap items-center gap-4 border border-border rounded-lg p-3">
              {config.photo && (
                el.image_url
                  ? <img src={el.image_url} alt="" className="w-20 h-16 object-cover rounded shrink-0" />
                  : <div className="w-20 h-16 rounded bg-muted flex items-center justify-center text-[10px] text-muted-foreground shrink-0">Sans photo</div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{el.titre}</p>
                {config.section === "actualite" && <p className="text-xs text-muted-foreground">{formatDate(el.date_publication)}</p>}
                {el.texte && <p className="text-xs text-muted-foreground line-clamp-2">{el.texte}</p>}
              </div>
              <div className="flex flex-wrap gap-2 sm:shrink-0">
                {config.ordonnable && (
                  <>
                    <Button variant="outline" size="icon" className="h-9 w-9" title="Monter" aria-label={`Monter ${el.titre}`}
                      disabled={occupe || i === 0} onClick={() => deplacer(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon" className="h-9 w-9" title="Descendre" aria-label={`Descendre ${el.titre}`}
                      disabled={occupe || i === elements.length - 1} onClick={() => deplacer(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                  </>
                )}
                <Button variant="outline" size="sm" className="gap-1.5" disabled={occupe} onClick={() => setOuvert(el.id)}>
                  <Pencil className="h-3.5 w-3.5" /> Modifier
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5 text-destructive" disabled={occupe} onClick={() => supprimer(el)}>
                  <Trash2 className="h-3.5 w-3.5" /> Supprimer
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const AdminAccueilPage = () => {
  const { user, roles, loading, hasRole } = useAuth();
  const autorise = hasRole("gestionnaire_site"); // vrai aussi pour l'admin général
  const navigate = useNavigate();
  const [onglet, setOnglet] = useState(0);
  const blocs = useAccueilBlocs();
  const actualites = useActualites();

  useEffect(() => {
    if (loading) return;
    if (!user) navigate("/login");
    // Les rôles arrivent un peu après la session : on attend de les connaître avant de refuser l'accès
    else if (roles.length > 0 && !autorise) navigate("/admin");
  }, [loading, user, roles, autorise, navigate]);

  // Une simple coupure réseau ne doit pas fermer un formulaire en cours de saisie
  const erreur = !blocs.data || !actualites.data;
  const chargement = !autorise ||blocs.isLoading || actualites.isLoading;

  return (
    <Layout>
      <div className="bg-primary py-8">
        <div className="container flex flex-wrap items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/admin")} aria-label="Retour au tableau de bord"
            className="text-primary-foreground hover:bg-primary-foreground/10">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <p className="text-primary-foreground/60 text-xs mb-0.5">Administration</p>
            <h1 className="font-display text-2xl text-primary-foreground">Page d'accueil</h1>
          </div>
          <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-primary-foreground hover:underline">
            <ExternalLink className="h-4 w-4" /> Voir le site
          </a>
        </div>
      </div>

      <section className="py-8 bg-muted/30 min-h-[60vh]">
        <div className="container max-w-4xl">
          <div className="flex flex-wrap gap-2 mb-6">
            {ONGLETS.map((o, i) => (
              <Button key={o.label} variant={i === onglet ? "default" : "outline"} aria-pressed={i === onglet} onClick={() => setOnglet(i)}>
                {o.label}
              </Button>
            ))}
          </div>

          {chargement ? (
            <p className="text-sm text-muted-foreground py-12 text-center">Chargement…</p>
          ) : erreur ? (
            <div className="bg-card border border-destructive/40 rounded-xl p-6 text-sm">
              <p className="font-semibold mb-1">Le contenu n'a pas pu être chargé.</p>
              <p className="text-muted-foreground">
                Vérifiez votre connexion internet puis rechargez la page. Si le problème continue, prévenez le responsable
                technique : le fichier add_accueil_contenus.sql doit avoir été exécuté dans Supabase.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {ONGLETS[onglet].sections.map(s => (
                <SectionManager key={s} config={CONFIGS[s]}
                  elements={s === "actualite" ? actualites.data! : blocs.data!.filter(b => b.section === s)} />
              ))}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default AdminAccueilPage;
