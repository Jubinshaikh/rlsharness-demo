-- Positive controls for the two single-user tenants in schema.sql.
BEGIN;
SET LOCAL ROLE authenticated;
DO $controls$
DECLARE
  tenant uuid;
  observed uuid;
  title_after text;
  affected integer;
BEGIN
  FOR fixture IN 1..2 LOOP
    tenant := format('00000000-0000-4000-8000-00000000000%s', fixture)::uuid;
    PERFORM set_config('request.jwt.claim.sub', tenant::text, true);
    IF current_user <> 'authenticated' OR auth.uid() IS DISTINCT FROM tenant
       OR NOT row_security_active('public.documents') THEN
      RAISE EXCEPTION 'Invalid identity or inactive RLS in tenant % control', fixture;
    END IF;
    SELECT tenant_id INTO STRICT observed FROM public.documents WHERE id = fixture;
    IF observed IS DISTINCT FROM tenant THEN
      RAISE EXCEPTION 'Unexpected owner for fixture %', fixture;
    END IF;
    INSERT INTO public.documents VALUES (fixture + 10, tenant, 'draft')
      RETURNING tenant_id INTO STRICT observed;
    IF observed IS DISTINCT FROM tenant THEN
      RAISE EXCEPTION 'Unexpected insert owner for tenant %', fixture;
    END IF;
    UPDATE public.documents SET title = 'edited' WHERE id = fixture + 10
      RETURNING title INTO STRICT title_after;
    IF title_after IS DISTINCT FROM 'edited' THEN
      RAISE EXCEPTION 'Update control failed for tenant %', fixture;
    END IF;
    DELETE FROM public.documents WHERE id = fixture + 10;
    GET DIAGNOSTICS affected = ROW_COUNT;
    IF affected <> 1 THEN
      RAISE EXCEPTION 'Delete control failed for tenant %', fixture;
    END IF;
  END LOOP;
END;
$controls$;
ROLLBACK;
