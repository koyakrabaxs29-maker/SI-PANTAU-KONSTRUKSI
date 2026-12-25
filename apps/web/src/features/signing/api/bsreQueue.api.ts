// [Oultra29] Klien API antrean BSrE & penandatanganan SPM SI-PANTAU KONSTRUKSI
import { APP_IDENTITY } from "@sipantau/shared";

export interface TenantRequestScope {
  tenantId?: string;
  fiscalYear?: number;
  roleCode?: string;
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

function buildScopeHeaders(scope: TenantRequestScope, requestId?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    [APP_IDENTITY.auditHeader]: requestId ?? `audit-${Date.now()}`,
  };
  if (scope.tenantId) headers["x-tenant-id"] = scope.tenantId;
  if (scope.fiscalYear) headers["x-fiscal-year"] = String(scope.fiscalYear);
  if (scope.roleCode) headers["x-role-code"] = scope.roleCode;
  return headers;
}

export async function fetchBsreQueue(
  scope: TenantRequestScope,
  options?: BsreQueueRequestOptions,
): Promise<unknown> {
  const url = `${resolveBsreBaseUrl(options?.baseUrl)}${APP_IDENTITY.apiPrefix}/disbursements/bsre-queue`;
  const res = await fetch(url, {
    method: "GET",
    headers: buildScopeHeaders(scope, options?.requestId),
    signal: options?.signal,
  });
  if (!res.ok) {
    throw new Error(`BSrE queue request failed (${res.status})`);
  }
  return res.json();
}

export async function signDisbursementSpm(
  scope: TenantRequestScope,
  disbursementId: string,
  payload: unknown,
  options?: BsreQueueRequestOptions,
): Promise<unknown> {
  const url = `${resolveBsreBaseUrl(options?.baseUrl)}${APP_IDENTITY.apiPrefix}/disbursements/${encodeURIComponent(
    disbursementId,
  )}/sign`;
  const res = await fetch(url, {
    method: "POST",
    headers: buildScopeHeaders(scope, options?.requestId),
    body: JSON.stringify(payload),
    signal: options?.signal,
  });
  if (!res.ok) {
    throw new Error(`BSrE sign request failed (${res.status})`);
  }
  return res.json();
}