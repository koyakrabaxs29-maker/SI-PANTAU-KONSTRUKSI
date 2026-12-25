CREATE TABLE IF NOT EXISTS contracts (
  id UUID PRIMARY KEY,
  opd_id UUID NOT NULL,
  tahun_anggaran SMALLINT NOT NULL,
  paket_id UUID NOT NULL,
  contract_number VARCHAR(128) NOT NULL,
  initial_contract_value BIGINT NOT NULL CHECK (initial_contract_value >= 0),
  approved_addendum_value BIGINT NOT NULL DEFAULT 0,
  advance_payment_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (advance_payment_pct BETWEEN 0 AND 100),
  retention_pct NUMERIC(5,2) NOT NULL DEFAULT 5 CHECK (retention_pct BETWEEN 0 AND 100),
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (opd_id, tahun_anggaran, paket_id)
);

CREATE TABLE IF NOT EXISTS contract_addendums (
  id UUID PRIMARY KEY,
  opd_id UUID NOT NULL,
  tahun_anggaran SMALLINT NOT NULL,
  contract_id UUID NOT NULL REFERENCES contracts(id) ON DELETE RESTRICT,
  reason_code VARCHAR(32) NOT NULL CHECK (reason_code IN ('CCO_VOLUME', 'CCO_SPEC', 'TIME_EXTENSION')),
  delta_value BIGINT NOT NULL,
  justification TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS berita_acara (
  id UUID PRIMARY KEY,
  opd_id UUID NOT NULL,
  tahun_anggaran SMALLINT NOT NULL,
  paket_id UUID NOT NULL,
  contract_id UUID REFERENCES contracts(id) ON DELETE RESTRICT,
  kind VARCHAR(24) NOT NULL CHECK (kind IN ('BA_PROGRESS', 'BAP_PAYMENT', 'BAST_HANDOVER')),
  termin_number SMALLINT NOT NULL DEFAULT 0 CHECK (termin_number >= 0),
  claimed_weight_pct NUMERIC(6,2) NOT NULL CHECK (claimed_weight_pct BETWEEN 0 AND 100),
  verified_weight_pct NUMERIC(6,2) NOT NULL CHECK (verified_weight_pct BETWEEN 0 AND 100),
  document_sha256 CHAR(64) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'VALIDATED', 'SIGNED_BSRE')),
  validated_by_role VARCHAR(24),
  validated_at TIMESTAMPTZ,
  bsre_cert_serial VARCHAR(128),
  signed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_ba_weight_aligned CHECK (verified_weight_pct >= claimed_weight_pct)
);

CREATE INDEX IF NOT EXISTS idx_contracts_scope
  ON contracts (opd_id, tahun_anggaran, paket_id);

CREATE INDEX IF NOT EXISTS idx_contract_addendums_contract
  ON contract_addendums (opd_id, tahun_anggaran, contract_id, status);

CREATE INDEX IF NOT EXISTS idx_berita_acara_scope
  ON berita_acara (opd_id, tahun_anggaran, paket_id, kind, status);

ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_contracts ON contracts;
CREATE POLICY rls_contracts ON contracts
  USING (
    current_setting('app.is_auditor', true) = 'true'
    OR (
      opd_id = current_setting('app.current_opd_id', true)::uuid
      AND tahun_anggaran = current_setting('app.current_fiscal_year', true)::smallint
    )
  );

ALTER TABLE contract_addendums ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_contract_addendums ON contract_addendums;
CREATE POLICY rls_contract_addendums ON contract_addendums
  USING (
    current_setting('app.is_auditor', true) = 'true'
    OR (
      opd_id = current_setting('app.current_opd_id', true)::uuid
      AND tahun_anggaran = current_setting('app.current_fiscal_year', true)::smallint
    )
  );

ALTER TABLE berita_acara ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_berita_acara ON berita_acara;
CREATE POLICY rls_berita_acara ON berita_acara
  USING (
    current_setting('app.is_auditor', true) = 'true'
    OR (
      opd_id = current_setting('app.current_opd_id', true)::uuid
      AND tahun_anggaran = current_setting('app.current_fiscal_year', true)::smallint
    )
  );