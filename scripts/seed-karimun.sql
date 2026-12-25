-- [Oultra29] Seed idempoten OPD Kabupaten Karimun & tahun anggaran SI-PANTAU KONSTRUKSI
BEGIN;

CREATE TABLE IF NOT EXISTS public.fiscal_years (
  tahun_anggaran   integer     PRIMARY KEY,
  label            text        NOT NULL,
  is_active        boolean     NOT NULL DEFAULT false,
  created_by       text        NOT NULL DEFAULT 'Oultra29',
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.opd_units (
  opd_id           uuid        PRIMARY KEY,
  kode_opd         text        NOT NULL UNIQUE,
  nama_opd         text        NOT NULL,
  singkatan        text        NOT NULL,
  kabupaten        text        NOT NULL DEFAULT 'Kabupaten Karimun',
  is_active        boolean     NOT NULL DEFAULT true,
  created_by       text        NOT NULL DEFAULT 'Oultra29',
  created_at       timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.fiscal_years (tahun_anggaran, label, is_active, created_by)
VALUES
  (2025, 'APBD Kabupaten Karimun TA 2025', false, 'Oultra29'),
  (2026, 'APBD Kabupaten Karimun TA 2026', true,  'Oultra29'),
  (2027, 'APBD Kabupaten Karimun TA 2027', false, 'Oultra29')
ON CONFLICT (tahun_anggaran) DO UPDATE
SET label = EXCLUDED.label,
    is_active = EXCLUDED.is_active;

INSERT INTO public.opd_units (opd_id, kode_opd, nama_opd, singkatan, kabupaten, is_active, created_by)
VALUES
  ('11111111-1111-4111-8111-111111111001', '4.01.01', 'Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Karimun', 'DPUPR', 'Kabupaten Karimun', true, 'Oultra29'),
  ('11111111-1111-4111-8111-111111111002', '4.01.02', 'Dinas Perumahan, Kawasan Permukiman dan Pertanahan Kabupaten Karimun', 'Disperkimtan', 'Kabupaten Karimun', true, 'Oultra29'),
  ('11111111-1111-4111-8111-111111111003', '1.10.01', 'Dinas Pemadam Kebakaran dan Penyelamatan Kabupaten Karimun', 'Damkar', 'Kabupaten Karimun', true, 'Oultra29'),
  ('11111111-1111-4111-8111-111111111004', '5.02.01', 'Badan Pengelolaan Keuangan dan Aset Daerah Kabupaten Karimun', 'BPKAD', 'Kabupaten Karimun', true, 'Oultra29'),
  ('11111111-1111-4111-8111-111111111005', '7.01.01', 'Inspektorat Daerah Kabupaten Karimun', 'Inspektorat', 'Kabupaten Karimun', true, 'Oultra29')
ON CONFLICT (opd_id) DO UPDATE
SET kode_opd = EXCLUDED.kode_opd,
    nama_opd = EXCLUDED.nama_opd,
    singkatan = EXCLUDED.singkatan,
    is_active = EXCLUDED.is_active;

-- Catat seed ke schema_migrations_sipantau bila tersedia (opsional audit)
DO $$
BEGIN
  IF to_regclass('public.schema_migrations_sipantau') IS NOT NULL THEN
    INSERT INTO public.schema_migrations_sipantau (version, filename, sha256, applied_by)
    VALUES ('seed_karimun', 'seed-karimun.sql', '0000000000000000000000000000000000000000000000000000000000000000', 'Oultra29')
    ON CONFLICT (version) DO NOTHING;
  END IF;
END
$$;

COMMIT;
