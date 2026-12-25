-- [Oultra29] Verifikasi RLS opd_id & append-only audit_logs SI-PANTAU KONSTRUKSI
\set ON_ERROR_STOP on

SELECT '=== 1. STATUS RLS TABEL INTI ===' AS section;
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'berita_acara', 'bsre_signing_queue', 'contract_addendums',
    'contracts', 'disbursements', 'progress_reports', 'audit_logs'
  )
ORDER BY tablename;

SELECT '=== 2. KEBIJAKAN (POLICY) RLS ===' AS section;
SELECT tablename, policyname, cmd, permissive, roles
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

SELECT '=== 3. TRIGGER APPEND-ONLY AUDIT_LOGS ===' AS section;
SELECT tgname, tgenabled::text AS enabled, pg_get_triggerdef(oid) AS trigger_def
FROM pg_trigger
WHERE tgrelid = 'public.audit_logs'::regclass
  AND NOT tgisinternal
ORDER BY tgname;

SELECT '=== 4. UJI ISOLASI RLS (NON-SUPERUSER PROBE) ===' AS section;
DO $$
DECLARE
  v_opd_dpupr uuid := '11111111-1111-4111-8111-111111111001';
  v_opd_damkar uuid := '11111111-1111-4111-8111-111111111003';
  v_has_opd_col boolean;
  v_cnt_a bigint;
  v_cnt_b bigint;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sipantau_rls_probe') THEN
    CREATE ROLE sipantau_rls_probe NOLOGIN;
  END IF;
  GRANT USAGE ON SCHEMA public TO sipantau_rls_probe;
  GRANT SELECT ON public.contracts, public.disbursements, public.bsre_signing_queue TO sipantau_rls_probe;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'contracts' AND column_name = 'opd_id'
  ) INTO v_has_opd_col;

  IF v_has_opd_col THEN
    PERFORM set_config('role', 'sipantau_rls_probe', true);
    PERFORM set_config('app.current_opd_id', v_opd_dpupr::text, true);
    PERFORM set_config('app.opd_id', v_opd_dpupr::text, true);
    SELECT count(*) INTO v_cnt_a FROM public.contracts;
    PERFORM set_config('app.current_opd_id', v_opd_damkar::text, true);
    PERFORM set_config('app.opd_id', v_opd_damkar::text, true);
    SELECT count(*) INTO v_cnt_b FROM public.contracts;
    RESET ROLE;
    RAISE NOTICE '[Oultra29] Probe contracts count DPUPR=%, Damkar=%', v_cnt_a, v_cnt_b;
  END IF;
END
$$;

SELECT '=== 5. UJI APPEND-ONLY AUDIT_LOGS (PROBE + ROLLBACK) ===' AS section;
BEGIN;
  INSERT INTO public.audit_logs (
    user_id, role_code, opd_id, tahun_anggaran, ip_address, device_info,
    action, entity_type, entity_id, before_data, after_data, created_at
  ) VALUES (
    '22222222-2222-4222-8222-222222222001'::uuid,
    'PPK',
    '11111111-1111-4111-8111-111111111001'::uuid,
    2026,
    '127.0.0.1'::inet,
    'Oultra29-verify-script',
    'VERIFY_APPEND_ONLY',
    'system_check',
    '33333333-3333-4333-8333-333333333001'::uuid,
    NULL,
    '{"source":"Oultra29"}'::jsonb,
    now()
  );

  SAVEPOINT sp_probe_audit;
  DO $$
  DECLARE
    v_mutated boolean := false;
  BEGIN
    BEGIN
      UPDATE public.audit_logs SET action = 'MUTATED' WHERE action = 'VERIFY_APPEND_ONLY';
      v_mutated := true;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE '[OK] UPDATE audit_logs ditolak: %', SQLERRM;
    END;
    IF v_mutated THEN RAISE EXCEPTION '[FAIL] UPDATE audit_logs tidak terblokir!'; END IF;

    BEGIN
      DELETE FROM public.audit_logs WHERE action = 'VERIFY_APPEND_ONLY';
      v_mutated := true;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE '[OK] DELETE audit_logs ditolak: %', SQLERRM;
    END;
    IF v_mutated THEN RAISE EXCEPTION '[FAIL] DELETE audit_logs tidak terblokir!'; END IF;
  END
  $$;
  ROLLBACK TO SAVEPOINT sp_probe_audit;
ROLLBACK;
