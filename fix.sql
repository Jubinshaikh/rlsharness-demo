BEGIN;
ALTER POLICY documents_read ON public.documents USING (tenant_id = auth.uid());
ALTER POLICY documents_edit ON public.documents USING (tenant_id = auth.uid()) WITH CHECK (tenant_id = auth.uid());
COMMIT;
