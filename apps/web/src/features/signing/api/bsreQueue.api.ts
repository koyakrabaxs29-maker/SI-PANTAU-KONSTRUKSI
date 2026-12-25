import { APP_IDENTITY } from "@sipantau/shared";
import type { BsreQueueItem } from "../components/BsreQueueTable.js";

export interface TenantRequestScope {
  opdId: string;
  tahunAnggaran: number;
  isAuditor?: boolean;
  actorUserId: string;
  signerRole: "PPK_SKPD" | "PPK_UNIT" | "PA" | "KPA";
}

export interface RetryBsreJobInput {
  jobId: string;
  disbursementId: string;
  documentSha256: string;
  passphraseToken: string;
}

export interface RetryBsreJobResponse {
  requestId: string;
  data: {
    jobId: string;
    status: BsreQueueItem["status"];
    lockedSha256Prefix?: string;
    updatedAt: string;
  };
}

function buildScopeHeaders(scope: TenantRequestScope, requestId: string): Record<string, string> {
  return {
    "content-type": "application/json",
    "x-opd-id": scope.opdId,
    "x-tahun-anggaran": String(scope.tahunAnggaran),
    "x-is-auditor": scope.isAuditor ? "true" : "false",
    [APP_IDENTITY.auditHeader]: requestId,
  };
}

export async function fetchBsreQueue(
  baseUrl: string,
  scope: TenantRequestScope,
  signal?: AbortSignal,
): Promise<BsreQueueItem[]> {
  const requestId = `bsre-list-${Date.now()}`;
  const url = `${baseUrl.replace(/\/+$/, "")}${APP_IDENTITY.apiPrefix}/disbursements/bsre-queue`;

  const res = await fetch(url, {
    method: "GET",
    headers: buildScopeHeaders(scope, requestId),
    signal,
  });

  if (!res.ok) {
    throw new Error(`BSRE_QUEUE_FETCH_FAILED: HTTP ${res.status}`);
  }

  const payload = (await res.json()) as { data?: BsreQueueItem[] };
  return Array.isArray(payload.data) ? payload.data : [];
}

export async function retryBsreSigningJob(
  baseUrl: string,
  scope: TenantRequestScope,
  input: RetryBsreJobInput,
): Promise<RetryBsreJobResponse> {
  const requestId = `bsre-retry:${input.jobId}:${input.documentSha256.slice(0, 12)}`;
  const url = `${baseUrl.replace(/\/+$/, "")}${APP_IDENTITY.apiPrefix}/disbursements/${encodeURIComponent(
    input.disbursementId,
  )}/sign-spm`;

  const res = await fetch(url, {
    method: "POST",
    headers: buildScopeHeaders(scope, requestId),
    body: JSON.stringify({
      jobId: input.jobId,
      disbursementId: input.disbursementId,
      signerRole: scope.signerRole,
      actorUserId: scope.actorUserId,
      documentSha256: input.documentSha256,
      passphraseToken: input.passphraseToken,
      idempotencyKey: requestId,
    }),
  });

  if (!res.ok) {
    throw new Error(`BSRE_RETRY_FAILED: HTTP ${res.status}`);
  }

  return (await res.json()) as RetryBsreJobResponse;
}