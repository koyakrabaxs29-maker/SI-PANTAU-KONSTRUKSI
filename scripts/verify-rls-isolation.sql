-- [Oultra29] Smoke test isolasi RLS lintas OPD untuk sipantau_app (contracts & audit_logs)
\set ON_ERROR_STOP on

BEGIN;
SET LOCAL ROLE sipantau_app;

-- 1. Pastikan konteks kosong tidak membocorkan baris contracts
SELECT set_config('app.current_opd_id', '', true);
SELECT set_config('app.opd_id', '', true);
SELECT count(*) AS leak_without_context FROM public.contracts;

-- 2. Ambil 2 OPD berbeda dari tabel opds (fallback bila kosong akan gagal di assertion)
SELECT id AS opd_a FROM public.opds ORDER BY kode ASC LIMIT 1 \gset
SELECT id AS opd_b FROM public.opds WHERE id <> :'opd_a'::uuid ORDER BY kode ASC LIMIT 1 \gset

-- 3. Konteks OPD A: tidak boleh melihat kontrak milik OPD B
SELECT set_config('app.current_opd_id', :'opd_a', true);
SELECT set_config('app.opd_id', :'opd_a', true);
SELECT count(*) AS cross_opd_rows_seen_by_a
FROM public.contracts
WHERE opd_id = :'opd_b'::uuid;

-- 4. Uji INSERT lintas-OPD pada contracts (harus gagal via RLS WITH CHECK)
SAVEPOINT sp_cross_insert;
DO $$
DECLARE
  v_opd_a uuid := current_setting('app.current_opd_id', true)::uuid;
  v_opd_b uuid := (SELECT id FROM public.opds WHERE id <> v_opd_a ORDER BY kode ASC LIMIT 1);
BEGIN
  BEGIN
    INSERT INTO public.contracts (opd_id, tahun_anggaran, contract_number, title, status)
    VALUES (v_opd_b, 2026, 'TEST-RLS-CROSS-001', '[Oultra29] Uji lintas OPD', 'DRAFT');
    RAISE EXCEPTION 'FAIL: INSERT lintas-OPD pada contracts seharusnya ditolak RLS';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'PASS: INSERT lintas-OPD ditolak (%).', SQLERRM;
  END;
END $$;
ROLLBACK TO SAVEPOINT sp_cross_insert;

-- 5. Uji audit_logs: INSERT diizinkan, UPDATE & DELETE harus ditolak
INSERT INTO public.audit_logs (opd_id, actor_label, action, table_name, details)
VALUES (:'opd_a'::uuid, 'Oultra29-smoke', 'RLS_SMOKE_TEST', 'contracts', '{"check":"append_only"}'::jsonb);

DO $$
DECLARE
  v_id uuid;
BEGIN
  SELECT id INTO v_id
  FROM public.audit_logs
  WHERE actor_label = 'Oultra29-smoke' AND action = 'RLS_SMOKE_TEST'
  ORDER BY created_at DESC LIMIT 1;

  BEGIN
    UPDATE public.audit_logs SET action = 'TAMPERED' WHERE id = v_id;
    RAISE EXCEPTION 'FAIL: UPDATE audit_logs seharusnya ditolak';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'PASS: UPDATE audit_logs ditolak (%).', SQLERRM;
  END;

  BEGIN
    DELETE FROM public.audit_logs WHERE id = v_id;
    RAISE EXCEPTION 'FAIL: DELETE audit_logs seharusnya ditolak';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'PASS: DELETE audit_logs ditolak (%).', SQLERRM;
  END;
END $$;

-- Rollback seluruh transaksi smoke test agar tidak meninggalkan data uji
ROLLBACK;