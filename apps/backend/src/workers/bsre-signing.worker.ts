import { createHash } from "node:crypto";

export interface BsreSignJob {
  disbursementId: string;
  signerRole: "PPK_SKPD" | "PPK_UNIT" | "PA" | "KPA";
  idempotencyKey: string;
  documentBytes: Uint8Array;
}

export class CircuitBreaker {
  private failures = 0;
  private openedUntil = 0;

  constructor(
    private readonly threshold = 5,
    private readonly cooldownMs = 30_000,
  ) {}

  canExecute(now = Date.now()): boolean {
    if (this.openedUntil === 0) return true;
    if (now >= this.openedUntil) {
      this.failures = 0;
      this.openedUntil = 0;
      return true;
    }
    return false;
  }

  recordFailure(now = Date.now()): void {
    this.failures += 1;
    if (this.failures >= this.threshold) {
      this.openedUntil = now + this.cooldownMs;
    }
  }

  recordSuccess(): void {
    this.failures = 0;
    this.openedUntil = 0;
  }
}

export function computeDocumentSha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function processBsreSigningJob(
  job: BsreSignJob,
  breaker: CircuitBreaker,
  signFn: (payload: BsreSignJob) => Promise<{ signedBytes: Uint8Array; certSerial: string }>,
) {
  if (!breaker.canExecute()) {
    throw new Error("BSRE_CIRCUIT_OPEN: Layanan TTE BSrE sedang dalam masa cooldown.");
  }
  const sourceSha256 = computeDocumentSha256(job.documentBytes);
  try {
    const signed = await signFn(job);
    breaker.recordSuccess();
    const lockedSha256 = computeDocumentSha256(signed.signedBytes);
    return {
      disbursementId: job.disbursementId,
      idempotencyKey: job.idempotencyKey,
      sourceSha256,
      lockedSha256,
      certSerial: signed.certSerial,
    };
  } catch (err) {
    breaker.recordFailure();
    throw err;
  }
}