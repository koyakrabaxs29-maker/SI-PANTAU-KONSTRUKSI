import { calculateTerminPayment, type TerminCalculationInput } from "@sipantau/shared";
import { assertCanSignSpm, assertCanVerifySpp } from "./disbursements.policy.js";
import { isChecklistComplete, type SignSpmInput, type VerifyDisbursementInput } from "./disbursements.schema.js";
import type { DisbursementsRepository, TenantContext } from "./disbursements.repository.js";

export interface SigningQueueProducer {
  enqueueVerificationStatementPdf(job: {
    disbursementId: string;
    signerRole: "PPK_SKPD" | "PPK_UNIT";
    idempotencyKey: string;
  }): Promise<void>;
  enqueueBsreSpmSigning(job: {
    disbursementId: string;
    signerRole: "PA" | "KPA";
    idempotencyKey: string;
  }): Promise<void>;
}

export class DisbursementsService {
  constructor(
    private readonly repo: DisbursementsRepository,
    private readonly queue: SigningQueueProducer,
  ) {}

  computeTerminSnapshot(input: TerminCalculationInput) {
    return calculateTerminPayment(input);
  }

  async verifySpp(ctx: TenantContext, input: VerifyDisbursementInput) {
    assertCanVerifySpp(input.actorRole, input.hasKpa);

    const existing = await this.repo.findByIdempotencyKey(ctx, input.idempotencyKey);
    if (existing) return existing;

    if (!isChecklistComplete(input.checklist)) {
      const returned = await this.repo.returnForChecklistFix(
        ctx,
        input.disbursementId,
        input.checklist,
        input.notes ?? "Checklist kelengkapan belum terpenuhi.",
      );
      await this.repo.appendAudit({
        ctx,
        userId: input.actorUserId,
        roleCode: input.actorRole,
        action: "RETURN_SPP_CHECKLIST",
        entityId: input.disbursementId,
        afterData: { status: returned.status },
      });
      return returned;
    }

    const verifiedAtDate = new Date();
    const deadlineDate = new Date(verifiedAtDate.getTime() + 2 * 24 * 60 * 60 * 1000);

    const updated = await this.repo.markVerifiedReadySpm(ctx, {
      id: input.disbursementId,
      checklist: input.checklist,
      verifiedAt: verifiedAtDate.toISOString(),
      spmDeadlineAt: deadlineDate.toISOString(),
      idempotencyKey: input.idempotencyKey,
    });

    await this.queue.enqueueVerificationStatementPdf({
      disbursementId: input.disbursementId,
      signerRole: input.actorRole,
      idempotencyKey: `stmt:${input.idempotencyKey}`,
    });

    await this.repo.appendAudit({
      ctx,
      userId: input.actorUserId,
      roleCode: input.actorRole,
      action: "VERIFY_SPP_COMPLETE",
      entityId: input.disbursementId,
      afterData: { status: updated.status, spmDeadlineAt: updated.spmDeadlineAt },
    });

    return updated;
  }

  async requestSpmSigning(ctx: TenantContext, input: SignSpmInput) {
    const record = await this.repo.getById(ctx, input.disbursementId);
    if (!record) throw new Error("DISBURSEMENT_NOT_FOUND");

    assertCanSignSpm(input.actorRole, input.hasKpa, record.status);
    if (!input.sptjmAccepted) {
      throw new Error("SPTJM_REQUIRED: SPTJM wajib disetujui sebelum tanda tangan SPM-LS.");
    }

    await this.queue.enqueueBsreSpmSigning({
      disbursementId: input.disbursementId,
      signerRole: input.actorRole,
      idempotencyKey: input.idempotencyKey,
    });

    await this.repo.appendAudit({
      ctx,
      userId: input.actorUserId,
      roleCode: input.actorRole,
      action: "ENQUEUE_SPM_BSRE_SIGN",
      entityId: input.disbursementId,
      afterData: { idempotencyKey: input.idempotencyKey },
    });

    return { queued: true, disbursementId: input.disbursementId };
  }
}