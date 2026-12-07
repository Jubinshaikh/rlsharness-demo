-- Run as one statement to collect a consistent snapshot. No application rows are read.
SELECT json_build_object(
  'version', 2,
  'tables', COALESCE(json_agg(json_build_object(
    'name', c.relname,
    'rls', c.relrowsecurity,
    'force_rls', c.relforcerowsecurity,
    'access', (SELECT json_object_agg(client.role_name,
      CASE WHEN r.oid IS NOT NULL THEN json_build_object(
        'superuser', r.rolsuper, 'bypass_rls', r.rolbypassrls,
        'owner_privileges', pg_catalog.pg_has_role(r.oid, c.relowner, 'USAGE'),
        'schema_usage', pg_catalog.has_schema_privilege(r.oid, n.oid, 'USAGE'),
        'table_privileges', ARRAY(
          SELECT perm FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE',
                                        'REFERENCES','TRIGGER','MAINTAIN']) perm
          WHERE pg_catalog.has_table_privilege(r.oid, c.oid, perm) ORDER BY perm)
      ) END)
      FROM (VALUES ('anon'), ('authenticated')) client(role_name)
      LEFT JOIN pg_catalog.pg_roles r ON r.rolname = client.role_name),
    'policies', (SELECT COALESCE(json_agg(json_build_object(
      'name', p.policyname, 'operation', p.cmd, 'mode', p.permissive,
      'roles', ARRAY(SELECT r FROM unnest(p.roles) r ORDER BY r),
      'using', p.qual, 'check', p.with_check
    ) ORDER BY p.policyname), '[]'::json)
    FROM pg_catalog.pg_policies p
    WHERE p.schemaname = n.nspname AND p.tablename = c.relname)
  ) ORDER BY c.relname), '[]'::json)
) AS snapshot
FROM pg_catalog.pg_class c
JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p');
