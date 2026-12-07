-- Synthetic single-user tenants. Each tenant_id equals its sole user's UUID.
CREATE ROLE authenticated;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE TABLE public.documents (id integer PRIMARY KEY, tenant_id uuid NOT NULL, title text NOT NULL);
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
CREATE POLICY documents_read ON public.documents FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY documents_edit ON public.documents FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (tenant_id = auth.uid());
CREATE POLICY documents_add ON public.documents FOR INSERT TO authenticated WITH CHECK (tenant_id = auth.uid());
CREATE POLICY documents_remove ON public.documents FOR DELETE TO authenticated USING (tenant_id = auth.uid());
INSERT INTO public.documents VALUES
  (1, '00000000-0000-4000-8000-000000000001', 'Tenant A draft'),
  (2, '00000000-0000-4000-8000-000000000002', 'Tenant B draft');
