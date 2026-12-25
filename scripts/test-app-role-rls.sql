-- [Oultra29] Pengujian end-to-end sipantau_app (RLS opd_id & append-only audit_logs)
\set ON_ERROR_STOP on

SELECT '=== 1. IDENTITAS KONEKSI & ROLE ===' AS section;
SELECT current_user AS role_aktif, session_user AS sesi_awal, current_database() AS db_name;

SELECT '=== 2. UJI FAIL-CLOSED & ISOLASI RLS ANTAR OPD (CONTRACTS) ===' AS section;
BEGIN;
  DO $$
  DECLARE
    v_opd_dpupr uuid := '11111111-1111-4111-8111-111111111001';
    v_opd_damkar uuid := '11111111-1111-4111-8111-111111111003';
    v_contract_id uuid := '44444444-4444-4444-8444-444444444001';
    v_has_contracts boolean := (to_regclass('public.contracts') IS NOT NULL);
    v_cnt_no_ctx bigint;
    v_cnt_dpupr bigint;
    v_cnt_damkar bigint;
    v_inserted_ok boolean := false;
  BEGIN
    IF NOT v_has_contracts THEN
      RAISE NOTICE '[INFO] Tabel public.contracts tidak ditemukan; lewati uji RLS contracts.';
      RETURN;
    END IF;

    -- Konteks kosong: pastikan fail-closed (0 baris atau ditolak cast uuid)
    PERFORM set_config('app.current_opd_id', '', true);
    PERFORM set_config('app.opd_id', '', true);
    BEGIN
      SELECT count(*) INTO v_cnt_no_ctx FROM public.contracts;
      RAISE NOTICE '[Oultra29] Contracts tanpa konteks OPD = %', v_cnt_no_ctx;
      IF v_cnt_no_ctx > 0 THEN
        RAISE EXCEPTION '[FAIL] Fail-closed bocor: % baris terlihat tanpa konteks OPD!', v_cnt_no_ctx;
      END IF;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE NOTICE '[OK] Fail-closed via cast uuid kosong: %', SQLERRM;
    END;

    -- Konteks DPUPR: insert probe bila skema kompatibel
    PERFORM set_config('app.current_opd_id', v_opd_dpupr::text, true);
    PERFORM set_config('app.opd_id', v_opd_dpupr::text, true);
    BEGIN
      INSERT INTO public.contracts (id, opd_id, tahun_anggaran, nomor_kontrak)
      VALUES (v_contract_id, v_opd_dpupr, 2026, 'PROBE-DPUPR-OULTRA29');
      v_inserted_ok := true;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE '[INFO] INSERT probe contracts dilewati (sesuaikan kolom wajib): %', SQLERRM;
    END;

    SELECT count(*) INTO v_cnt_dpupr FROM public.contracts;

    -- Pindah ke konteks Damkar: baris DPUPR tidak boleh terlihat
    PERFORM set_config('app.current_opd_id', v_opd_damkar::text, true);
    PERFORM set_config('app.opd_id', v_opd_damkar::text, true);
    SELECT count(*) INTO v_cnt_damkar FROM public.contracts;

    RAISE NOTICE '[Oultra29] Contracts DPUPR=%, Damkar=% (probe_inserted=%)', v_cnt_dpupr, v_cnt_damkar, v_inserted_ok;
    IF v_inserted_ok AND v_cnt_damkar > 0 THEN
      RAISE EXCEPTION '[FAIL] Isolasi RLS bocor: konteks Damkar melihat % baris contracts milik DPUPR!', v_cnt_damkar;
    END IF;
  END
  $$;
ROLLBACK;

SELECT '=== 3. UJI APPEND-ONLY AUDIT_LOGS SEBAGAI sipantau_app ===' AS section;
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
    'Oultra29-app-role-test',
    'APP_ROLE_PROBE',
    'contracts',
    '44444444-4444-4444-8444-444444444001'::uuid,
    NULL,
    '{"actor":"Oultra29"}'::jsonb,
    now()
  );

  SAVEPOINT sp_audit_app_probe;
  DO $$
  DECLARE
    v_mutated boolean := false;
  BEGIN
    BEGIN
      UPDATE public.audit_logs SET action = 'MUTATED' WHERE action = 'APP_ROLE_PROBE';
      v_mutated := true;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE '[OK] UPDATE audit_logs ditolak untuk sipantau_app: %', SQLERRM;
    END;
    IF v_mutated THEN RAISE EXCEPTION '[FAIL] UPDATE audit_logs tidak terblokir untuk sipantau_app!'; END IF;

    BEGIN
      DELETE FROM public.audit_logs WHERE action = 'APP_ROLE_PROBE';
      v_mutated := true;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE '[OK] DELETE audit_logs ditolak untuk sipantau_app: %', SQLERRM;
    END;
    IF v_mutated THEN RAISE EXCEPTION '[FAIL] DELETE audit_logs tidak terblokir untuk sipantau_app!'; END IF;
  END
  $$;
  ROLLBACK TO SAVEPOINT sp_audit_app_probe;
ROLLBACK;
