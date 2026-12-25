CREATE TABLE IF NOT EXISTS role_assignments (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  opd_id UUID NOT NULL,
  tahun_anggaran SMALLINT NOT NULL,
  paket_id UUID,
  role_code VARCHAR(32) NOT NULL,
  sk_number VARCHAR(128) NOT NULL,
  sk_file_key TEXT NOT NULL,
  competency_cert_key TEXT,
  valid_from DATE NOT NULL,
  valid_until DATE,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS disbursements (
  id UUID PRIMARY KEY,
  opd_id UUID NOT NULL,
  tahun_anggaran SMALLINT NOT NULL,
  paket_id UUID NOT NULL,
  has_kpa BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(32) NOT NULL DEFAULT 'SPP_DRAFT',
  gross_termin_value BIGINT NOT NULL,
  advance_deduction BIGINT NOT NULL DEFAULT 0,
  retention_deduction BIGINT NOT NULL DEFAULT 0,
  late_penalty BIGINT NOT NULL DEFAULT 0,
  net_payable BIGINT NOT NULL,
  checklist_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  return_notes TEXT,
  verified_at TIMESTAMPTZ,
  spm_deadline_at TIMESTAMPTZ,
  verification_doc_sha256 CHAR(64),
  spm_doc_sha256 CHAR(64),
  idempotency_key VARCHAR(128) UNIQUE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_disbursements_scope
  ON disbursements (opd_id, tahun_anggaran, paket_id, status);

ALTER TABLE disbursements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_disbursements ON disbursements;
CREATE POLICY rls_disbursements ON disbursements
  USING (
    current_setting('app.is_auditor', true) = 'true'
    OR (
      opd_id = current_setting('app.current_opd_id', true)::uuid
      AND tahun_anggaran = current_setting('app.current_fiscal_year', true)::smallint
    )
  );