-- ============================================================
-- Rôle « Gestionnaire du site » : peut modifier uniquement la page
-- d'accueil, les actualités du blog et la bande passante
-- À exécuter dans Supabase → SQL Editor, après add_accueil_contenus.sql
-- ============================================================
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'gestionnaire_site';

-- Comparaison en texte : PostgreSQL interdit d'utiliser une valeur d'enum
-- dans la même transaction que celle qui l'ajoute
CREATE OR REPLACE FUNCTION public.peut_gerer_accueil(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.is_admin_general(_user_id)
    OR (
      EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role::text = 'gestionnaire_site')
      AND NOT public.is_blocked(_user_id)
    )
$$;

DROP POLICY IF EXISTS "Admin general gere l'accueil" ON public.accueil_contenus;
DROP POLICY IF EXISTS "Gestionnaires gerent l'accueil" ON public.accueil_contenus;
CREATE POLICY "Gestionnaires gerent l'accueil" ON public.accueil_contenus
  FOR ALL TO authenticated
  USING (public.peut_gerer_accueil(auth.uid()))
  WITH CHECK (public.peut_gerer_accueil(auth.uid()));

DROP POLICY IF EXISTS "Admin general gere les photos accueil" ON storage.objects;
DROP POLICY IF EXISTS "Gestionnaires gerent les photos accueil" ON storage.objects;
CREATE POLICY "Gestionnaires gerent les photos accueil" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'media' AND name LIKE 'accueil/%' AND public.peut_gerer_accueil(auth.uid()))
  WITH CHECK (bucket_id = 'media' AND name LIKE 'accueil/%' AND public.peut_gerer_accueil(auth.uid()));
