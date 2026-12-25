-- [Oultra29] SI-PANTAU KONSTRUKSI - Migrasi 004: BSrE Signing Queue & RLS
CREATE TABLE IF NOT EXISTS public.bsre_signing_queue (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    opd_id            TEXT NOT NULL,
    tahun_anggaran    INTEGER NOT NULL,
    disbursement_id   TEXT NOT NULL,
    job_type          TEXT NOT NULL CHECK (job_type IN ('VERIFICATION_PDF', 'SPM_BSRE_SIGN')),
    document_sha256   TEXT NOT NULL,
    signer_nik        TEXT NOT NULL,
    signer_role       TEXT NOT NULL,
    status            TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'SIGNED', 'FAILED', 'DEAD_LETTER')),
    attempts          INTEGER NOT NULL DEFAULT 0,
    max_attempts      INTEGER NOT NULL DEFAULT 5,
    next_retry_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_error        TEXT,
    bsre_ref_id       TEXT,
    signed_sha256     TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    signed_at         TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_bsre_queue_tenant_status
    ON public.bsre_signing_queue (opd_id, tahun_anggaran, status, next_retry_at);

CREATE INDEX IF NOT EXISTS idx_bsre_queue_disbursement
    ON public.bsre_signing_queue (disbursement_id, job_type);

CREATE UNIQUE INDEX IF NOT EXISTS uq_bsre_queue_doc_lock
    ON public.bsre_signing_queue (disbursement_id, job_type, document_sha256)
    WHERE status IN ('PENDING', 'PROCESSING', 'SIGNED');

ALTER TABLE public.bsre_signing_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bsre_signing_queue FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS bsre_queue_tenant_isolation ON public.bsre_signing_queue;
CREATE POLICY bsre_queue_tenant_isolation ON public.bsre_signing_queue
    USING (
        opd_id = COALESCE(current_setting('app.current_opd_id', true), '')
        AND tahun_anggaran = COALESCE(NULLIF(current_setting('app.current_tahun_anggaran', true), '')::INTEGER, -1)
    )
    WITH CHECK (
        opd_id = COALESCE(current_setting('app.current_opd_id', true), '')
        AND tahun_anggaran = COALESCE(NULLIF(current_setting('app.current_tahun_anggaran', true), '')::INTEGER, -1)
    );