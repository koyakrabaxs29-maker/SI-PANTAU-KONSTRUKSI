-- [Oultra29] SI-PANTAU KONSTRUKSI - Kabupaten Karimun
-- Migrasi 004: Tabel antrean TTE BSrE & isolasi multi-tenant RLS

BEGIN;

CREATE TABLE IF NOT EXISTS bsre_signing_queue (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opd_id              UUID NOT NULL,
  tahun_anggaran      INTEGER NOT NULL CHECK (tahun_anggaran BETWEEN 2000 AND 2100),
  disbursement_id     UUID NOT NULL REFERENCES disbursements(id) ON DELETE RESTRICT,
  document_code       VARCHAR(64) NOT NULL,
  signer_role         VARCHAR(16) NOT NULL CHECK (
                        signer_role IN ('PPK_SKPD', 'PPK_UNIT', 'PA', 'KPA')
                      ),
  status              VARCHAR(24) NOT NULL DEFAULT 'QUEUED' CHECK (
                        status IN ('QUEUED', 'CIRCUIT_COOLDOWN', 'SIGNED_LOCKED', 'FAILED')
                      ),
  source_sha256       CHAR(64) NOT NULL CHECK (source_sha256 ~ '^[0-9a-f]{64}$'),
  locked_sha256       CHAR(64) NULL CHECK (
                        locked_sha256 IS NULL OR locked_sha256 ~ '^[0-9a-f]{64}$'
                      ),
  idempotency_key     VARCHAR(160) NOT NULL,
  attempt_count       INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  cooldown_until_at   TIMESTAMPTZ NULL,
  last_error          TEXT NULL,
  signed_at           TIMESTAMPTZ NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at          TIMESTAMPTZ NULL,
  CONSTRAINT uq_bsre_queue_idempotency UNIQUE (opd_id, tahun_anggaran, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_bsre_queue_scope_poll
  ON bsre_signing_queue (opd_id, tahun_anggaran, updated_at DESC, id DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_bsre_queue_disbursement
  ON bsre_signing_queue (disbursement_id)
  WHERE deleted_at IS NULL;

CREATE OR REPLACE FUNCTION set_bsre_queue_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bsre_queue_updated_at ON bsre_signing_queue;
CREATE TRIGGER trg_bsre_queue_updated_at
  BEFORE UPDATE ON bsre_signing_queue
  FOR EACH ROW
  EXECUTE FUNCTION set_bsre_queue_updated_at();

ALTER TABLE bsre_signing_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE bsre_signing_queue FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_bsre_queue_select_tenant_or_auditor ON bsre_signing_queue;
CREATE POLICY p_bsre_queue_select_tenant_or_auditor
  ON bsre_signing_queue
  FOR SELECT
  USING (
    deleted_at IS NULL
    AND (
      current_setting('app.is_auditor', true) = 'true'
      OR (
        opd_id = NULLIF(current_setting('app.current_opd_id', true), '')::uuid
        AND tahun_anggaran = NULLIF(current_setting('app.current_fiscal_year', true), '')::integer
      )
    )
  );

DROP POLICY IF EXISTS p_bsre_queue_insert_tenant ON bsre_signing_queue;
CREATE POLICY p_bsre_queue_insert_tenant
  ON bsre_signing_queue
  FOR INSERT
  WITH CHECK (
    opd_id = NULLIF(current_setting('app.current_opd_id', true), '')::uuid
    AND tahun_anggaran = NULLIF(current_setting('app.current_fiscal_year', true), '')::integer
  );

DROP POLICY IF EXISTS p_bsre_queue_update_tenant ON bsre_signing_queue;
CREATE POLICY p_bsre_queue_update_tenant
  ON bsre_signing_queue
  FOR UPDATE
  USING (
    opd_id = NULLIF(current_setting('app.current_opd_id', true), '')::uuid
    AND tahun_anggaran = NULLIF(current_setting('app.current_fiscal_year', true), '')::integer
  )
  WITH CHECK (
    opd_id = NULLIF(current_setting('app.current_opd_id', true), '')::uuid
    AND tahun_anggaran = NULLIF(current_setting('app.current_fiscal_year', true), '')::integer
  );

COMMIT;