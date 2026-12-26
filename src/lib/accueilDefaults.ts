import type { AccueilContenu, AccueilSection } from "@/hooks/useAccueil";

// Contenu de secours, affiché seulement si la base de données est injoignable.
// Pour modifier le site, utiliser la page /admin/accueil.
const bloc = (section: AccueilSection, id: number, champs: Partial<AccueilContenu> & { titre: string }): AccueilContenu => ({
  id: `defaut-${section}-${id}`,
  section,
  texte: null,
  sous_titre: null,
  texte_2: null,
  image_url: null,
  categorie: null,
  auteur: null,
  annee: null,
  date_publication: "2026-01-01",
  ordre: id,
  ...champs,
});

export const CONTENUS_DEFAUT: AccueilContenu[] = [
  bloc("president", 1, {
    titre: "Mot de bienvenue par le Président",
    texte: "Bien-aimés frères et sœurs en Christ, c'est avec une joie profonde et un cœur rempli de gratitude que je vous accueille en ce lieu saint, la maison de notre Seigneur. Au nom de l'église évangélique du Congo, je vous dis : Mbote na bino nyonso!",
    sous_titre: "Encouragement et inspiration",
    texte_2: "Dans notre Congo bien-aimé, nous sommes appelés à être des lumières dans un monde en quête d'espoir. Que notre foi soit un phare qui guide nos pas, que notre amour soit un témoignage vivant de la présence de Christ en nous.",
    image_url: "/images/images/presidentEglise.jpg",
  }),
  bloc("decouverte", 1, {
    titre: "A la découverte de l'EEC",
    texte: "L'Église Évangélique du Congo est une institution spirituelle et sociale clé en République du Congo. Forte de son héritage missionnaire, elle continue d'influencer la vie religieuse et socioculturelle du pays à travers la prédication de l'Évangile et ses actions en faveur de la communauté.",
  }),
  bloc("bureau", 1, {
    titre: "Le Bureau synodal",
    texte: "Les membres du nouveau bureau synodal élu lors du dernier congrès Synodal pour un mandat de 5 ans.",
    image_url: "/images/images/bureauSyn.jpg",
  }),
  bloc("station", 1, { titre: "Ngouedi", texte: "Consistoire du Pool — l'une des premières stations fondées par les missionnaires de la SMEP.", image_url: "/images/images/ngouedi.jpg" }),
  bloc("station", 2, { titre: "Kolo", texte: "Consistoire des Plateaux — station historique au cœur du pays." }),
  bloc("station", 3, { titre: "Loutété", texte: "Consistoire du Niari — rayonnement évangélique dans le Sud." }),
  bloc("evenement", 1, { titre: "Le Centenaire de l'EEC", annee: "1909 – 2009", texte: "Célébration du centenaire de la présence évangélique au Congo." }),
  bloc("evenement", 2, { titre: "Centenaire de KOLO & Cinquantenaire du CBE", texte: "Double anniversaire marquant l'histoire des missions et du CBE." }),
  bloc("evenement", 3, { titre: "Autres Grands Événements", texte: "Conventions, jubilés et rassemblements nationaux de l'EEC." }),
  bloc("ticker", 1, { titre: "📢 Bienvenue sur le portail officiel de l'Église Évangélique du Congo" }),
  bloc("ticker", 2, { titre: "🙏 Culte dominical chaque dimanche à 9h00 dans votre paroisse" }),
];
