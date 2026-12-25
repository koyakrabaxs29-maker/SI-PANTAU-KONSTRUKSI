import type { TenantContext } from "../modules/disbursements/disbursements.repository.js";

export interface FastifyHeaderMap {
  [key: string]: string | string[] | undefined;
}

export interface FastifyRequestLike<TBody = unknown, TParams = Record<string, string>, TQuery = Record<string, string>> {
  headers: FastifyHeaderMap;
  body: TBody;
  params: TParams;
  query: TQuery;
}

export interface FastifyReplyLike {
  code(statusCode: number): FastifyReplyLike;
  header(name: string, value: string): FastifyReplyLike;
  send(payload: unknown): unknown;
}

export interface FastifyInstanceLike {
  post(path: string, handler: (req: FastifyRequestLike<any, any, any>, reply: FastifyReplyLike) => Promise<unknown>): void;
  get(path: string, handler: (req: FastifyRequestLike<any, any, any>, reply: FastifyReplyLike) => Promise<unknown>): void;
}

function readHeader(headers: FastifyHeaderMap, key: string): string | undefined {
  const raw = headers[key.toLowerCase()] ?? headers[key];
  if (Array.isArray(raw)) return raw[0];
  return raw;
}

export function extractTenantContext(headers: FastifyHeaderMap): TenantContext {
  const opdId = readHeader(headers, "x-opd-id");
  const fiscalYearRaw = readHeader(headers, "x-tahun-anggaran");
  const isAuditorRaw = readHeader(headers, "x-is-auditor");

  if (!opdId) {
    throw new Error("MISSING_TENANT_SCOPE: Header x-opd-id wajib dikirim.");
  }
  const tahunAnggaran = Number(fiscalYearRaw);
  if (!Number.isInteger(tahunAnggaran) || tahunAnggaran < 2000 || tahunAnggaran > 2100) {
    throw new Error("INVALID_FISCAL_YEAR: Header x-tahun-anggaran tidak valid.");
  }

  return {
    opdId,
    tahunAnggaran,
    isAuditor: isAuditorRaw === "true",
  };
}

export function resolveRequestId(headers: FastifyHeaderMap): string {
  return readHeader(headers, "x-sipantau-request-id") ?? `req-${Date.now()}`;
}