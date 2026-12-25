-- [Oultra29] Seed idempoten role_assignments (PA, KPA, PPK, BENDAHARA) SI-PANTAU KONSTRUKSI
\set ON_ERROR_STOP on

BEGIN;
  WITH seed_rows (seq, rseq, id, user_id, opd_id, singkatan, role_code, sk_number, sk_file_key, valid_from) AS (
    VALUES
      -- 1. DPUPR (4.01.01)
      (1,1,'55555555-5555-4555-8555-000100000001'::uuid,'22222222-2222-4222-8222-000100000001'::uuid,'11111111-1111-4111-8111-111111111001'::uuid,'DPUPR','PA','SK-KRM/DPUPR/PA/2026-01','sk-assignments/2026/dpupr-pa.pdf','2026-01-01'::date),
      (1,2,'55555555-5555-4555-8555-000100000002'::uuid,'22222222-2222-4222-8222-000100000002'::uuid,'11111111-1111-4111-8111-111111111001'::uuid,'DPUPR','KPA','SK-KRM/DPUPR/KPA/2026-01','sk-assignments/2026/dpupr-kpa.pdf','2026-01-01'::date),
      (1,3,'55555555-5555-4555-8555-000100000003'::uuid,'22222222-2222-4222-8222-000100000003'::uuid,'11111111-1111-4111-8111-111111111001'::uuid,'DPUPR','PPK','SK-KRM/DPUPR/PPK/2026-01','sk-assignments/2026/dpupr-ppk.pdf','2026-01-01'::date),
      (1,4,'55555555-5555-4555-8555-000100000004'::uuid,'22222222-2222-4222-8222-000100000004'::uuid,'11111111-1111-4111-8111-111111111001'::uuid,'DPUPR','BENDAHARA','SK-KRM/DPUPR/BND/2026-01','sk-assignments/2026/dpupr-bendahara.pdf','2026-01-01'::date),
      -- 2. Disperkimtan (4.01.02)
      (2,1,'55555555-5555-4555-8555-000200000001'::uuid,'22222222-2222-4222-8222-000200000001'::uuid,'11111111-1111-4111-8111-111111111002'::uuid,'Disperkimtan','PA','SK-KRM/DISPERKIMTAN/PA/2026-01','sk-assignments/2026/disperkimtan-pa.pdf','2026-01-01'::date),
      (2,2,'55555555-5555-4555-8555-000200000002'::uuid,'22222222-2222-4222-8222-000200000002'::uuid,'11111111-1111-4111-8111-111111111002'::uuid,'Disperkimtan','KPA','SK-KRM/DISPERKIMTAN/KPA/2026-01','sk-assignments/2026/disperkimtan-kpa.pdf','2026-01-01'::date),
      (2,3,'55555555-5555-4555-8555-000200000003'::uuid,'22222222-2222-4222-8222-000200000003'::uuid,'11111111-1111-4111-8111-111111111002'::uuid,'Disperkimtan','PPK','SK-KRM/DISPERKIMTAN/PPK/2026-01','sk-assignments/2026/disperkimtan-ppk.pdf','2026-01-01'::date),
      (2,4,'55555555-5555-4555-8555-000200000004'::uuid,'22222222-2222-4222-8222-000200000004'::uuid,'11111111-1111-4111-8111-111111111002'::uuid,'Disperkimtan','BENDAHARA','SK-KRM/DISPERKIMTAN/BND/2026-01','sk-assignments/2026/disperkimtan-bendahara.pdf','2026-01-01'::date),
      -- 3. Damkar (1.10.01)
      (3,1,'55555555-5555-4555-8555-000300000001'::uuid,'22222222-2222-4222-8222-000300000001'::uuid,'11111111-1111-4111-8111-111111111003'::uuid,'Damkar','PA','SK-KRM/DAMKAR/PA/2026-01','sk-assignments/2026/damkar-pa.pdf','2026-01-01'::date),
      (3,2,'55555555-5555-4555-8555-000300000002'::uuid,'22222222-2222-4222-8222-000300000002'::uuid,'11111111-1111-4111-8111-111111111003'::uuid,'Damkar','KPA','SK-KRM/DAMKAR/KPA/2026-01','sk-assignments/2026/damkar-kpa.pdf','2026-01-01'::date),
      (3,3,'55555555-5555-4555-8555-000300000003'::uuid,'22222222-2222-4222-8222-000300000003'::uuid,'11111111-1111-4111-8111-111111111003'::uuid,'Damkar','PPK','SK-KRM/DAMKAR/PPK/2026-01','sk-assignments/2026/damkar-ppk.pdf','2026-01-01'::date),
      (3,4,'55555555-5555-4555-8555-000300000004'::uuid,'22222222-2222-4222-8222-000300000004'::uuid,'11111111-1111-4111-8111-111111111003'::uuid,'Damkar','BENDAHARA','SK-KRM/DAMKAR/BND/2026-01','sk-assignments/2026/damkar-bendahara.pdf','2026-01-01'::date),
      -- 4. BPKAD (5.02.01)
      (4,1,'55555555-5555-4555-8555-000400000001'::uuid,'22222222-2222-4222-8222-000400000001'::uuid,'11111111-1111-4111-8111-111111111004'::uuid,'BPKAD','PA','SK-KRM/BPKAD/PA/2026-01','sk-assignments/2026/bpkad-pa.pdf','2026-01-01'::date),
      (4,2,'55555555-5555-4555-8555-000400000002'::uuid,'22222222-2222-4222-8222-000400000002'::uuid,'11111111-1111-4111-8111-111111111004'::uuid,'BPKAD','KPA','SK-KRM/BPKAD/KPA/2026-01','sk-assignments/2026/bpkad-kpa.pdf','2026-01-01'::date),
      (4,3,'55555555-5555-4555-8555-000400000003'::uuid,'22222222-2222-4222-8222-000400000003'::uuid,'11111111-1111-4111-8111-111111111004'::uuid,'BPKAD','PPK','SK-KRM/BPKAD/PPK/2026-01','sk-assignments/2026/bpkad-ppk.pdf','2026-01-01'::date),
      (4,4,'55555555-5555-4555-8555-000400000004'::uuid,'22222222-2222-4222-8222-000400000004'::uuid,'11111111-1111-4111-8111-111111111004'::uuid,'BPKAD','BENDAHARA','SK-KRM/BPKAD/BND/2026-01','sk-assignments/2026/bpkad-bendahara.pdf','2026-01-01'::date),
      -- 5. Inspektorat (7.01.01)
      (5,1,'55555555-5555-4555-8555-000500000001'::uuid,'22222222-2222-4222-8222-000500000001'::uuid,'11111111-1111-4111-8111-111111111005'::uuid,'Inspektorat','PA','SK-KRM/INSPEKTORAT/PA/2026-01','sk-assignments/2026/inspektorat-pa.pdf','2026-01-01'::date),
      (5,2,'55555555-5555-4555-8555-000500000002'::uuid,'22222222-2222-4222-8222-000500000002'::uuid,'11111111-1111-4111-8111-111111111005'::uuid,'Inspektorat','KPA','SK-KRM/INSPEKTORAT/KPA/2026-01','sk-assignments/2026/inspektorat-kpa.pdf','2026-01-01'::date),
      (5,3,'55555555-5555-4555-8555-000500000003'::uuid,'22222222-2222-4222-8222-000500000003'::uuid,'11111111-1111-4111-8111-111111111005'::uuid,'Inspektorat','PPK','SK-KRM/INSPEKTORAT/PPK/2026-01','sk-assignments/2026/inspektorat-ppk.pdf','2026-01-01'::date),
      (5,4,'55555555-5555-4555-8555-000500000004'::uuid,'22222222-2222-4222-8222-000500000004'::uuid,'11111111-1111-4111-8111-111111111005'::uuid,'Inspektorat','BENDAHARA','SK-KRM/INSPEKTORAT/BND/2026-01','sk-assignments/2026/inspektorat-bendahara.pdf','2026-01-01'::date)
  )
  INSERT INTO public.role_assignments (
    id, user_id, opd_id, tahun_anggaran, role_code,
    sk_number, sk_file_key, valid_from
  )
  SELECT
    s.id, s.user_id, s.opd_id, 2026::smallint, s.role_code,
    s.sk_number, s.sk_file_key, s.valid_from
  FROM seed_rows s
  ON CONFLICT (id) DO NOTHING;
COMMIT;

SELECT '=== REKAP ROLE_ASSIGNMENTS PER OPD (TA 2026) ===' AS section;
SELECT
  o.singkatan,
  ra.opd_id,
  ra.role_code,
  count(*) AS total_rows
FROM public.role_assignments ra
LEFT JOIN public.opd_units o ON o.opd_id = ra.opd_id
WHERE ra.tahun_anggaran = 2026
GROUP BY o.singkatan, ra.opd_id, ra.role_code
ORDER BY o.singkatan NULLS LAST, ra.role_code;
