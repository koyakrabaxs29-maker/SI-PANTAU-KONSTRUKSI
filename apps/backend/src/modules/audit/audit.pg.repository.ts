import type { PgTenantContextRunner } from "../../db/pg-tenant-context.runner.js";
import type { TenantContext } from "../disbursements/disbursements.repository.js";
import type { AuditLogFilter, AuditLogRepository } from "./audit.service.js";

export type AuditEntry = Awaited<ReturnType<AuditLogRepository["listLogs"]>>[number];

interface AuditLogRow {
  id: string;
  opd_id: string;
  tahun_anggaran: number;
  user_id: string;
  role_code: string;
  action: string;
  entity_type: string;
  entity_id: string;
  after_data: Record<string, unknown> | null;
  created_at: string;
}

export class PgAuditRepository implements AuditLogRepository {
  constructor(private readonly runner: PgTenantContextRunner) {}

  async listLogs(ctx: TenantContext, filter: AuditLogFilter = {}): Promise<AuditEntry[]> {
    return this.runner.runInTenantTransaction(ctx, async (client) => {
      const conditions: string[] = [];
      const params: unknown[] = [];

      if (filter.entityId) {
        params.push(filter.entityId);
        conditions.push(`entity_id = $${params.length}`);
      }
      if (filter.action) {
        params.push(filter.action);
        conditions.push(`action = $${params.length}`);
      }

      const rawLimit = filter.limit ?? 100;
      const safeLimit = Math.min(500, Math.max(1, Math.trunc(rawLimit)));
      params.push(safeLimit);

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const sql = `
        SELECT
          id,
          opd_id,
          tahun_anggaran,
          user_id,
          role_code,
          action,
          entity_type,
          entity_id,
          after_data,
          created_at::text AS created_at
        FROM audit_logs
        ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT $${params.length}
      `;

      const res = await client.query<AuditLogRow>(sql, params);
      return res.rows.map((row) => ({
        id: row.id,
        opdId: row.opd_id,
        tahunAnggaran: Number(row.tahun_anggaran),
        userId: row.user_id,
        roleCode: row.role_code,
        action: row.action,
        entityType: row.entity_type,
        entityId: row.entity_id,
        afterData: row.after_data ?? {},
        createdAt: row.created_at,
      }));
    });
  }
}