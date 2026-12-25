-- [Oultra29] Provisi role aplikasi non-superuser sipantau_app untuk SI-PANTAU KONSTRUKSI
\set ON_ERROR_STOP on
\if :{?app_role_password}
\else
\set app_role_password 'ChangeMe_SipantauApp_2026!'
\endif

DO $$
DECLARE
  v_pwd text := current_setting('sipantau.app_role_password', true);
BEGIN
  IF v_pwd IS NULL OR length(trim(v_pwd)) = 0 THEN
    v_pwd := 'ChangeMe_SipantauApp_2026!';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sipantau_app') THEN
    EXECUTE format('CREATE ROLE sipantau_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION PASSWORD %L', v_pwd);
  ELSE
    EXECUTE format('ALTER ROLE sipantau_app WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION PASSWORD %L', v_pwd);
  END IF;
END
$$;

REVOKE ALL ON SCHEMA public FROM sipantau_app;
GRANT USAGE ON SCHEMA public TO sipantau_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO sipantau_app;

-- [Oultra29] Hak akses tabel master & operasional (aman bila tabel belum ada)
DO $$
DECLARE
  t text;
  v_rls_tables text[] := ARRAY['berita_acara', 'bsre_signing_queue', 'contract_addendums', 'contracts', 'disbursements', 'progress_reports'];
  v_ref_tables text[] := ARRAY['fiscal_years', 'opd_units', 'role_assignments'];
BEGIN
  FOREACH t IN ARRAY v_ref_tables LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('GRANT SELECT ON TABLE public.%I TO sipantau_app', t);
    END IF;
  END LOOP;

  FOREACH t IN ARRAY v_rls_tables LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO sipantau_app', t);
    END IF;
  END LOOP;

  IF to_regclass('public.audit_logs') IS NOT NULL THEN
    REVOKE ALL ON TABLE public.audit_logs FROM sipantau_app;
    GRANT SELECT, INSERT ON TABLE public.audit_logs TO sipantau_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.audit_logs FROM sipantau_app;
  END IF;
END
$$;

-- [Oultra29] Default privileges untuk objek baru di skema public
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO sipantau_app;

SELECT '=== VERIFIKASI PRIVILEGE sipantau_app ===' AS section;
SELECT table_name, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND grantee = 'sipantau_app'
ORDER BY table_name, privilege_type;

SELECT '=== VERIFIKASI FORCE RLS TABEL INTI ===' AS section;
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS force_rls
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('berita_acara', 'bsre_signing_queue', 'contract_addendums', 'contracts', 'disbursements', 'progress_reports', 'audit_logs')
ORDER BY c.relname;
