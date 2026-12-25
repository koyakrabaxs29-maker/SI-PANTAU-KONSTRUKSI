// [Oultra29] Handler antrean BSrE & mutasi tanda tangan SPM (idempotent)
import { APP_IDENTITY } from "@sipantau/shared";

export interface SignSpmRequestBody {
  jobId?: string;
  disbursementId?: string;
  signerRole?: string;
  actorUserId?: string;
  documentSha256?: string;
  passphraseToken?: string;
  idempotencyKey?: string;
}

export interface BsreQueueRecord {
  jobId: string;
  disbursementId: string;
  spmNumber: string;
  contractorName: string;
  amountIdr: number;
  status: "QUEUED" | "RETRY_PENDING" | "SIGNED" | "FAILED" | "CIRCUIT_COOLDOWN";
  lockedSha256Prefix: string;
  updatedAt: string;
}

const DEFAULT_QUEUE: BsreQueueRecord[] = [
  {
    jobId: "bsre-job-001",
    disbursementId: "spm-karimun-2026-001",
    spmNumber: "001/SPM-LS/DPUPR-KRM/2026",
    contractorName: "CV Karimun Jaya Konstruksi",
    amountIdr: 485000000,
    status: "RETRY_PENDING",
    lockedSha256Prefix: "9f86d081884c",
    updatedAt: "2026-12-25 20:15",
  },
];

const idempotencyCache = new Map<
  string,
  {
    requestId: string;
    data: {
      jobId: string;
      status: BsreQueueRecord["status"];
      lockedSha256Prefix: string;
      updatedAt: string;
    };
  }
>();

export function listBsreQueueRecords(): BsreQueueRecord[] {
  return DEFAULT_QUEUE;
}

export function handleSignSpmMutation(params: {
  disbursementId: string;
  auditRequestId?: string;
  body: SignSpmRequestBody;
}): {
  statusCode: number;
  payload: Record<string, unknown>;
} {
  const { disbursementId, auditRequestId, body } = params;
  const jobId = (body.jobId ?? `job-${disbursementId}`).trim();
  const sha = (body.documentSha256 ?? "").trim();
  const key = (body.idempotencyKey ?? auditRequestId ?? `sign:${disbursementId}:${jobId}`).trim();

  if (!body.passphraseToken || !body.passphraseToken.trim()) {
    return {
      statusCode: 400,
      payload: {
        error: "PASSPHRASE_TOKEN_REQUIRED",
        message: "Token passphrase BSrE wajib diisi.",
        [APP_IDENTITY.auditHeader]: auditRequestId ?? key,
      },
    };
  }

  const existing = idempotencyCache.get(key);
  if (existing) {
    return {
      statusCode: 200,
      payload: {
        requestId: existing.requestId,
        idempotentReplay: true,
        data: existing.data,
      },
    };
  }

  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  const prefix = sha ? sha.slice(0, 12) : "locked-sha256";
  const record = DEFAULT_QUEUE.find(
    (r) => r.disbursementId === disbursementId || r.jobId === jobId,
  );

  const nextStatus: BsreQueueRecord["status"] = "QUEUED";
  if (record) {
    record.status = nextStatus;
    record.lockedSha256Prefix = prefix;
    record.updatedAt = nowStr;
  }

  const result = {
    requestId: auditRequestId ?? key,
    data: {
      jobId,
      status: nextStatus,
      lockedSha256Prefix: prefix,
      updatedAt: nowStr,
    },
  };

  idempotencyCache.set(key, result);
  return { statusCode: 200, payload: result };
}
export const listBsreQueue = listBsreQueueRecords;
