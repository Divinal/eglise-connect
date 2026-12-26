import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type AccueilSection = "president" | "actualite" | "decouverte" | "bureau" | "station" | "evenement" | "ticker";

export interface AccueilContenu {
  id: string;
  section: AccueilSection;
  titre: string;
  texte: string | null;
  sous_titre: string | null;
  texte_2: string | null;
  image_url: string | null;
  categorie: string | null;
  auteur: string | null;
  annee: string | null;
  /** AAAA-MM-JJ */
  date_publication: string;
  ordre: number;
}

// La table n'est pas encore dans les types générés de Supabase
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const accueilTable = () => (supabase as any).from("accueil_contenus");

export const ACCUEIL_KEY = ["accueil_contenus"];
const OPTIONS = { staleTime: 60_000, retry: 1 };

/** Tous les blocs de l'accueil et de la bande passante, sauf les actualités. */
export const useAccueilBlocs = () =>
  useQuery<AccueilContenu[]>({
    queryKey: [...ACCUEIL_KEY, "blocs"],
    queryFn: async () => {
      const { data, error } = await accueilTable()
        .select("*").neq("section", "actualite").order("ordre").order("created_at");
      if (error) throw error;
      return data;
    },
    ...OPTIONS,
  });

/** Actualités du blog, de la plus récente à la plus ancienne. */
export const useActualites = (limite?: number) =>
  useQuery<AccueilContenu[]>({
    queryKey: [...ACCUEIL_KEY, "actualites", limite ?? "toutes"],
    queryFn: async () => {
      let requete = accueilTable()
        .select("*").eq("section", "actualite")
        .order("date_publication", { ascending: false }).order("created_at", { ascending: false });
      if (limite) requete = requete.limit(limite);
      const { data, error } = await requete;
      if (error) throw error;
      return data;
    },
    ...OPTIONS,
  });

export const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
