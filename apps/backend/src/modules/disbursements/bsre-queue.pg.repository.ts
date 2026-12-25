import type { PgTenantContextRunner } from "../../db/pg-tenant-context.runner.js";
import type { TenantContext } from "./disbursements.repository.js";

export type BsreQueueStatusDto =
  | "QUEUED"
  | "CIRCUIT_COOLDOWN"
  | "SIGNED_LOCKED"
  | "FAILED";

export interface BsreQueueItemDto {
  jobId: string;
  disbursementId: string;
  documentCode: string;
  signerRole: "PPK_SKPD" | "PPK_UNIT" | "PA" | "KPA";
  status: BsreQueueStatusDto;
  sourceSha256Prefix: string;
  lockedSha256Prefix?: string;
  documentSha256: string;
  updatedAt: string;
}

export interface BsreQueueRepository {
  listQueue(ctx: TenantContext, limit?: number): Promise<BsreQueueItemDto[]>;
}

interface BsreQueueRow {
  job_id: string;
  disbursement_id: string;
  document_code: string;
  signer_role: "PPK_SKPD" | "PPK_UNIT" | "PA" | "KPA";
  status: BsreQueueStatusDto;
  source_sha256: string;
  locked_sha256: string | null;
  updated_at: string;
}

export class PgBsreQueueRepository implements BsreQueueRepository {
  constructor(private readonly runner: PgTenantContextRunner) {}

  async listQueue(ctx: TenantContext, limit = 100): Promise<BsreQueueItemDto[]> {
    const safeLimit = Math.min(250, Math.max(1, Math.trunc(limit)));

    return this.runner.runInTenantTransaction(ctx, async (client) => {
      const res = await client.query<BsreQueueRow>(
        `SELECT
          q.id AS job_id,
          q.disbursement_id,
          q.document_code,
          q.signer_role,
          q.status,
          q.source_sha256,
          q.locked_sha256,
          to_char(q.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI') AS updated_at
         FROM bsre_signing_queue q
         WHERE q.deleted_at IS NULL
         ORDER BY q.updated_at DESC, q.id DESC
         LIMIT $1`,
        [safeLimit],
      );

      return res.rows.map((row) => ({
        jobId: row.job_id,
        disbursementId: row.disbursement_id,
        documentCode: row.document_code,
        signerRole: row.signer_role,
        status: row.status,
        sourceSha256Prefix: row.source_sha256.slice(0, 8),
        lockedSha256Prefix: row.locked_sha256 ? row.locked_sha256.slice(0, 8) : undefined,
        documentSha256: row.source_sha256,
        updatedAt: row.updated_at,
      }));
    });
  }
}