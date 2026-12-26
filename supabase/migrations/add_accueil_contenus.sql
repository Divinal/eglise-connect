-- ============================================================
-- Contenu de la page d'accueil, du blog et de la bande passante,
-- modifiable depuis /admin/accueil
-- À exécuter une fois dans Supabase → SQL Editor
-- ============================================================
CREATE TABLE IF NOT EXISTS public.accueil_contenus (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section           TEXT NOT NULL CHECK (section IN ('president', 'actualite', 'decouverte', 'bureau', 'station', 'evenement', 'ticker')),
  titre             TEXT NOT NULL,
  texte             TEXT,
  sous_titre        TEXT,
  texte_2           TEXT,
  image_url         TEXT,
  categorie         TEXT,
  auteur            TEXT,
  annee             TEXT,
  date_publication  DATE NOT NULL DEFAULT CURRENT_DATE,
  ordre             INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ces sections n'ont qu'un seul bloc sur la page d'accueil
CREATE UNIQUE INDEX IF NOT EXISTS accueil_contenus_section_unique
  ON public.accueil_contenus (section)
  WHERE section IN ('president', 'decouverte', 'bureau');

ALTER TABLE public.accueil_contenus ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Accueil visible par tous" ON public.accueil_contenus;
CREATE POLICY "Accueil visible par tous" ON public.accueil_contenus
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin general gere l'accueil" ON public.accueil_contenus;
CREATE POLICY "Admin general gere l'accueil" ON public.accueil_contenus
  FOR ALL TO authenticated
  USING (public.is_admin_general(auth.uid()))
  WITH CHECK (public.is_admin_general(auth.uid()));

DROP TRIGGER IF EXISTS update_accueil_contenus_updated_at ON public.accueil_contenus;
CREATE TRIGGER update_accueil_contenus_updated_at
  BEFORE UPDATE ON public.accueil_contenus
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Photos : l'admin général gère le dossier "accueil" du bucket "media"
DROP POLICY IF EXISTS "Admin general gere les photos accueil" ON storage.objects;
CREATE POLICY "Admin general gere les photos accueil" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'media' AND name LIKE 'accueil/%' AND public.is_admin_general(auth.uid()))
  WITH CHECK (bucket_id = 'media' AND name LIKE 'accueil/%' AND public.is_admin_general(auth.uid()));

-- ============================================================
-- Contenu actuel du site (inséré seulement si la table est vide)
-- ============================================================
INSERT INTO public.accueil_contenus
  (section, titre, texte, sous_titre, texte_2, image_url, categorie, auteur, annee, date_publication, ordre)
SELECT v.section, v.titre, v.texte, v.sous_titre, v.texte_2, v.image_url, v.categorie, v.auteur, v.annee,
       COALESCE(v.date_publication::date, CURRENT_DATE), v.ordre
FROM (VALUES
  ('president', 'Mot de bienvenue par le Président',
   'Bien-aimés frères et sœurs en Christ, c''est avec une joie profonde et un cœur rempli de gratitude que je vous accueille en ce lieu saint, la maison de notre Seigneur. Au nom de l''église évangélique du Congo, je vous dis : Mbote na bino nyonso!',
   'Encouragement et inspiration',
   'Dans notre Congo bien-aimé, nous sommes appelés à être des lumières dans un monde en quête d''espoir. Que notre foi soit un phare qui guide nos pas, que notre amour soit un témoignage vivant de la présence de Christ en nous.',
   '/images/images/presidentEglise.jpg', NULL, NULL, NULL, NULL, 0),

  ('decouverte', 'A la découverte de l''EEC',
   'L''Église Évangélique du Congo est une institution spirituelle et sociale clé en République du Congo. Forte de son héritage missionnaire, elle continue d''influencer la vie religieuse et socioculturelle du pays à travers la prédication de l''Évangile et ses actions en faveur de la communauté.',
   NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0),

  ('bureau', 'Le Bureau synodal',
   'Les membres du nouveau bureau synodal élu lors du dernier congrès Synodal pour un mandat de 5 ans.',
   NULL, NULL, '/images/images/bureauSyn.jpg', NULL, NULL, NULL, NULL, 0),

  ('station', 'Ngouedi', 'Consistoire du Pool — l''une des premières stations fondées par les missionnaires de la SMEP.', NULL, NULL, '/images/images/ngouedi.jpg', NULL, NULL, NULL, NULL, 1),
  ('station', 'Kolo', 'Consistoire des Plateaux — station historique au cœur du pays.', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2),
  ('station', 'Loutété', 'Consistoire du Niari — rayonnement évangélique dans le Sud.', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3),
  ('station', 'Autre Station', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 4),

  ('evenement', 'Le Centenaire de l''EEC', 'Célébration du centenaire de la présence évangélique au Congo.', NULL, NULL, NULL, NULL, NULL, '1909 – 2009', NULL, 1),
  ('evenement', 'Centenaire de KOLO & Cinquantenaire du CBE', 'Double anniversaire marquant l''histoire des missions et du CBE.', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2),
  ('evenement', 'Autres Grands Événements', 'Conventions, jubilés et rassemblements nationaux de l''EEC.', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3),

  ('ticker', '📢 Bienvenue sur le portail officiel de l''Église Évangélique du Congo', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1),
  ('ticker', '✝️ 60e Anniversaire du CBE — Célébration le 15 juin 2026 à Brazzaville', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2),
  ('ticker', '📖 22ème Synode de l''EEC — Résolutions disponibles en ligne', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3),
  ('ticker', '🙏 Culte dominical chaque dimanche à 9h00 dans votre paroisse', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 4),
  ('ticker', '🌍 Diaspora EEC Europe — Première convention continentale à Paris', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 5),
  ('ticker', '🎓 IFPN — Inscriptions ouvertes pour la nouvelle promotion pastorale', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 6),

  ('actualite', '60e anniversaire du CBE',
   'Les délégués de toutes les régions se sont réunis pour le 22ème Synode de l''Église Évangélique du Congo. Trois jours d''échanges, de prière et de délibérations ont abouti à des résolutions historiques pour l''avenir de notre communauté.',
   NULL, NULL, NULL, 'Vie Synodale', 'Rédaction EEC', NULL, '2026-05-12', 0),
  ('actualite', 'La Jeunesse de l''EEC : Gardiens de la Foi pour Demain',
   'Le grand rassemblement de la jeunesse EEC a réuni plus de 2 000 jeunes venus des quatre coins du pays. Ateliers bibliques, concerts de louange et engagement missionnaire ont marqué cet événement qui restera gravé dans les mémoires.',
   NULL, NULL, NULL, 'Jeunesse', 'Département de la Jeunesse', NULL, '2026-04-28', 0),
  ('actualite', 'Champs de Mission : L''EEC à l''œuvre dans les zones reculées',
   'Nos équipes missionnaires ont atteint plusieurs villages isolés du Congo profond. Plantations d''Églises, soins médicaux et alphabétisation : découvrez le témoignage poignant de ces serviteurs engagés sur le terrain.',
   NULL, NULL, NULL, 'Mission', 'Département de l''Évangélisation', NULL, '2026-04-15', 0),
  ('actualite', 'Formation Pastorale à l''IFPN : Former les Serviteurs de Demain',
   'La nouvelle promotion de l''Institut de Formation Pastorale et de Nouvelles a officiellement commencé ses cours. 45 étudiants venus de 12 consistoires se forment pour servir l''Église avec excellence et intégrité.',
   NULL, NULL, NULL, 'Formation', 'IFPN', NULL, '2026-04-05', 0),
  ('actualite', 'Diaspora EEC Europe : L''Église sans Frontières',
   'Les communautés EEC de la diaspora en Europe se sont retrouvées à Paris pour leur première convention continentale. Un moment fort d''unité, de partage et de renouvellement de l''engagement envers l''Église mère au Congo.',
   NULL, NULL, NULL, 'Diaspora', 'Bureau Synodal', NULL, '2026-03-20', 0),
  ('actualite', 'Le Département de la Santé : Soigner Corps et Âme',
   'Les hôpitaux et centres de santé de l''EEC ont soigné plus de 150 000 patients en 2025. Retour sur une année de dévouement et d''excellence médicale au service des plus vulnérables, dans l''esprit du Christ guérisseur.',
   NULL, NULL, NULL, 'Santé', 'Département de la Santé', NULL, '2026-03-08', 0)
) AS v(section, titre, texte, sous_titre, texte_2, image_url, categorie, auteur, annee, date_publication, ordre)
WHERE NOT EXISTS (SELECT 1 FROM public.accueil_contenus);
