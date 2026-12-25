import { createHash } from "node:crypto";
import type { TenantContext } from "../modules/disbursements/disbursements.repository.js";
import type { PgBsreQueueRepository } from "../modules/disbursements/bsre-queue.pg.repository.js";
import type { SigningQueueProducer } from "../modules/disbursements/disbursements.service.js";

export interface BsreQueueRepositoryLike {
  enqueueJob(
    ctx: TenantContext,
    input: {
      disbursementId: string;
      jobType: "VERIFICATION_PDF" | "SPM_BSRE_SIGN";
      documentSha256: string;
      signerNik: string;
      signerRole: string;
      maxAttempts?: number;
    },
  ): Promise<{ id: string } | unknown>;
}

function normalizeSha256(seed: string): string {
  const cleaned = seed.trim().toLowerCase();
  if (/^[a-f0-9]{64}$/.test(cleaned)) {
    return cleaned;
  }
  return createHash("sha256").update(seed).digest("hex");
}

export class DbBsreSigningQueueProducer implements SigningQueueProducer {
  private readonly queueRepo: BsreQueueRepositoryLike;

  constructor(
    queueRepo: PgBsreQueueRepository | BsreQueueRepositoryLike,
    private readonly defaultContextProvider: () => TenantContext = () => ({
      opdId: "default-opd",
      tahunAnggaran: new Date().getFullYear(),
    }),
  ) {
    this.queueRepo = queueRepo as unknown as BsreQueueRepositoryLike;
  }

  async enqueueVerificationStatementPdf(payload: unknown): Promise<void> {
    const p = (payload ?? {}) as Record<string, unknown>;
    const ctx = this.extractTenantContext(p);
    const disbursementId = String(p.disbursementId ?? p.disbursement_id ?? "unknown");
    const docSeed = String(
      p.documentSha256 ?? p.document_sha256 ?? p.pdfBase64 ?? JSON.stringify(payload),
    );

    await this.queueRepo.enqueueJob(ctx, {
      disbursementId,
      jobType: "VERIFICATION_PDF",
      documentSha256: normalizeSha256(docSeed),
      signerNik: String(p.signerNik ?? p.signer_nik ?? "0000000000000000"),
      signerRole: String(p.signerRole ?? p.signer_role ?? "PPK_SKPD"),
      maxAttempts: Number(p.maxAttempts ?? 5),
    });
  }

  async enqueueBsreSpmSigning(payload: unknown): Promise<void> {
    const p = (payload ?? {}) as Record<string, unknown>;
    const ctx = this.extractTenantContext(p);
    const disbursementId = String(p.disbursementId ?? p.disbursement_id ?? "unknown");
    const docSeed = String(
      p.documentSha256 ?? p.document_sha256 ?? p.documentHash ?? JSON.stringify(payload),
    );

    await this.queueRepo.enqueueJob(ctx, {
      disbursementId,
      jobType: "SPM_BSRE_SIGN",
      documentSha256: normalizeSha256(docSeed),
      signerNik: String(p.signerNik ?? p.signer_nik ?? "0000000000000000"),
      signerRole: String(p.signerRole ?? p.signer_role ?? "PA"),
      maxAttempts: Number(p.maxAttempts ?? 5),
    });
  }

  private extractTenantContext(p: Record<string, unknown>): TenantContext {
    const fallback = this.defaultContextProvider();
    const rawCtx = (p.ctx ?? p.tenantContext ?? {}) as Record<string, unknown>;

    return {
      opdId: String(rawCtx.opdId ?? p.opdId ?? p.opd_id ?? fallback.opdId),
      tahunAnggaran: Number(
        rawCtx.tahunAnggaran ?? p.tahunAnggaran ?? p.tahun_anggaran ?? fallback.tahunAnggaran,
      ),
    };
  }
}