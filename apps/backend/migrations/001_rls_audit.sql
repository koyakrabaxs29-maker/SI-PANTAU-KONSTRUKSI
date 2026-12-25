CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL,
  role_code VARCHAR(32) NOT NULL,
  opd_id UUID NOT NULL,
  tahun_anggaran SMALLINT NOT NULL,
  ip_address INET NOT NULL,
  device_info TEXT NOT NULL,
  action VARCHAR(64) NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  entity_id UUID NOT NULL,
  before_data JSONB,
  after_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION prevent_audit_mutation() RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is immutable (append-only)';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_immutable ON audit_logs;
CREATE TRIGGER trg_audit_immutable
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();

CREATE TABLE IF NOT EXISTS progress_reports (
  id UUID PRIMARY KEY,
  opd_id UUID NOT NULL,
  tahun_anggaran SMALLINT NOT NULL,
  paket_id UUID NOT NULL,
  status VARCHAR(32) NOT NULL,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_progress_scope
  ON progress_reports (opd_id, tahun_anggaran, paket_id, status);

ALTER TABLE progress_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_progress_reports ON progress_reports;
CREATE POLICY rls_progress_reports ON progress_reports
  USING (
    current_setting('app.is_auditor', true) = 'true'
    OR (
      opd_id = current_setting('app.current_opd_id', true)::uuid
      AND tahun_anggaran = current_setting('app.current_fiscal_year', true)::smallint
    )
  );