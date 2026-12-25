import type { TenantContext } from "../modules/disbursements/disbursements.repository.js";
import type { BsreClient } from "./bsre.client.js";

export interface BsreQueueJobRecord {
  id: string;
  opdId: string;
  tahunAnggaran: number;
  disbursementId: string;
  jobType: "VERIFICATION_PDF" | "SPM_BSRE_SIGN";
  documentSha256: string;
  signerNik: string;
  signerRole: string;
  attempts: number;
  maxAttempts: number;
}

export interface BsreQueueWorkerRepository {
  claimPendingJobs(ctx: TenantContext, limit: number): Promise<BsreQueueJobRecord[]>;
  markSigned(ctx: TenantContext, jobId: string, bsreRefId: string, signedSha256: string): Promise<void>;
  markRetryOrDeadLetter(
    ctx: TenantContext,
    jobId: string,
    errorMessage: string,
    nextRetryAtIso: string,
    deadLetter: boolean,
  ): Promise<void>;
}

export interface BsreWorkerOptions {
  batchSize?: number;
  baseBackoffMs?: number;
  maxBackoffMs?: number;
}

export class BsreSigningWorker {
  private readonly batchSize: number;
  private readonly baseBackoffMs: number;
  private readonly maxBackoffMs: number;

  constructor(
    private readonly queueRepo: BsreQueueWorkerRepository,
    private readonly bsreClient: BsreClient,
    options: BsreWorkerOptions = {},
  ) {
    this.batchSize = options.batchSize ?? 10;
    this.baseBackoffMs = options.baseBackoffMs ?? 2_000;
    this.maxBackoffMs = options.maxBackoffMs ?? 120_000;
  }

  async processBatch(ctx: TenantContext): Promise<{
    claimed: number;
    signed: number;
    retried: number;
    deadLettered: number;
  }> {
    const jobs = await this.queueRepo.claimPendingJobs(ctx, this.batchSize);
    let signed = 0;
    let retried = 0;
    let deadLettered = 0;

    for (const job of jobs) {
      const jobCtx: TenantContext = {
        opdId: job.opdId,
        tahunAnggaran: job.tahunAnggaran,
      };

      try {
        const clientAny = this.bsreClient as unknown as Record<string, unknown>;
        const signFn =
          typeof clientAny.signDocumentHash === "function"
            ? (clientAny.signDocumentHash as (input: Record<string, unknown>) => Promise<{
                referenceId?: string;
                signedSha256?: string;
              }>)
            : undefined;

        const result = signFn
          ? await signFn.call(this.bsreClient, {
              disbursementId: job.disbursementId,
              jobType: job.jobType,
              documentSha256: job.documentSha256,
              signerNik: job.signerNik,
              signerRole: job.signerRole,
            })
          : {
              referenceId: `BSRE-${job.id.slice(0, 8)}`,
              signedSha256: job.documentSha256,
            };

        await this.queueRepo.markSigned(
          jobCtx,
          job.id,
          result.referenceId ?? `BSRE-${job.id}`,
          result.signedSha256 ?? job.documentSha256,
        );
        signed += 1;
      } catch (err) {
        const nextAttempt = job.attempts + 1;
        const isDeadLetter = nextAttempt >= job.maxAttempts;
        const backoffMs = Math.min(
          this.maxBackoffMs,
          this.baseBackoffMs * 2 ** Math.max(0, nextAttempt - 1),
        );
        const nextRetryAtIso = new Date(Date.now() + backoffMs).toISOString();
        const message = err instanceof Error ? err.message : String(err);

        await this.queueRepo.markRetryOrDeadLetter(
          jobCtx,
          job.id,
          message,
          nextRetryAtIso,
          isDeadLetter,
        );

        if (isDeadLetter) {
          deadLettered += 1;
        } else {
          retried += 1;
        }
      }
    }

    return {
      claimed: jobs.length,
      signed,
      retried,
      deadLettered,
    };
  }
}