// [Oultra29] Klien API antrean BSrE & retry SPM SI-PANTAU KONSTRUKSI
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

export interface BsreQueueRequestOptions {
  baseUrl?: string;
  signal?: AbortSignal;
  requestId?: string;
}

function resolveBsreBaseUrl(baseUrl?: string): string {
  const envBase =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_API_BASE_URL ?? "";
  const chosen = (baseUrl ?? envBase).trim();
  return chosen.replace(/\/+$/, "");
}

function buildScopeHeaders(scope: TenantRequestScope, requestId: string): Record<string, string> {
  return {
    "content-type": "application/json",
    "x-opd-id": scope.opdId,
    "x-tahun-anggaran": String(scope.tahunAnggaran),
    "x-is-auditor": scope.isAuditor ? "true" : "false",
    "x-actor-user-id": scope.actorUserId,
    "x-signer-role": scope.signerRole,
    [APP_IDENTITY.auditHeader]: requestId,
  };
}

export async function fetchBsreQueue(
  scope: TenantRequestScope,
  options?: BsreQueueRequestOptions,
): Promise<BsreQueueItem[]> {
  const requestId = options?.requestId ?? `bsre-list-${Date.now()}`;
  const url = `${resolveBsreBaseUrl(options?.baseUrl)}${APP_IDENTITY.apiPrefix}/disbursements/bsre-queue`;

  const res = await fetch(url, {
    method: "GET",
    headers: buildScopeHeaders(scope, requestId),
    signal: options?.signal,
  });

  if (!res.ok) {
    throw new Error(`BSRE_QUEUE_FETCH_FAILED: HTTP ${res.status}`);
  }

  const payload = (await res.json()) as { data?: BsreQueueItem[]; items?: BsreQueueItem[] };
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.items)) return payload.items;
  return [];
}

export async function retryBsreSigningJob(
  scope: TenantRequestScope,
  input: RetryBsreJobInput,
  options?: BsreQueueRequestOptions,
): Promise<RetryBsreJobResponse> {
  const requestId =
    options?.requestId ?? `bsre-retry:${input.jobId}:${input.documentSha256.slice(0, 12)}`;
  const url = `${resolveBsreBaseUrl(options?.baseUrl)}${APP_IDENTITY.apiPrefix}/disbursements/${encodeURIComponent(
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
    signal: options?.signal,
  });

  if (!res.ok) {
    throw new Error(`BSRE_RETRY_FAILED: HTTP ${res.status}`);
  }

  return (await res.json()) as RetryBsreJobResponse;
}