import type { TenantContext } from "../disbursements/disbursements.repository.js";

export interface AuditLogFilter {
  entityId?: string;
  action?: string;
  limit?: number;
}

export interface AuditLogRepository {
  listLogs(ctx: TenantContext, filter: AuditLogFilter): Promise<Array<{
    id: string;
    opdId: string;
    tahunAnggaran: number;
    userId: string;
    roleCode: string;
    action: string;
    entityId: string;
    createdAt: string;
  }>>;
}

export class AuditService {
  constructor(private readonly repo: AuditLogRepository) {}

  async getTrail(ctx: TenantContext, filter: AuditLogFilter = {}) {
    return this.repo.listLogs(ctx, {
      ...filter,
      limit: Math.min(filter.limit ?? 100, 500),
    });
  }
}