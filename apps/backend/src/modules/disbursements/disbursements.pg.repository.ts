import { randomUUID } from "node:crypto";
import type { DisbursementStatus } from "@sipantau/shared";
import type { PgTenantContextRunner } from "../../db/pg-tenant-context.runner.js";
import type { ChecklistPayload } from "./disbursements.schema.js";
import type {
  DisbursementRecord,
  DisbursementsRepository,
  TenantContext,
} from "./disbursements.repository.js";

interface DisbursementRow {
  id: string;
  opd_id: string;
  tahun_anggaran: number;
  paket_id: string;
  has_kpa: boolean;
  status: DisbursementStatus;
  net_payable: string | number;
  verified_at: string | null;
  spm_deadline_at: string | null;
  idempotency_key: string | null;
}

function mapRow(row: DisbursementRow): DisbursementRecord {
  return {
    id: row.id,
    opdId: row.opd_id,
    tahunAnggaran: Number(row.tahun_anggaran),
    paketId: row.paket_id,
    hasKpa: Boolean(row.has_kpa),
    status: row.status,
    netPayable: Number(row.net_payable),
    verifiedAt: row.verified_at ?? undefined,
    spmDeadlineAt: row.spm_deadline_at ?? undefined,
    idempotencyKey: row.idempotency_key ?? undefined,
  };
}

export class PgDisbursementsRepository implements DisbursementsRepository {
  constructor(private readonly runner: PgTenantContextRunner) {}

  async getById(ctx: TenantContext, id: string): Promise<DisbursementRecord | null> {
    return this.runner.runInTenantTransaction(ctx, async (client) => {
      const res = await client.query<DisbursementRow>(
        `SELECT id, opd_id, tahun_anggaran, paket_id, has_kpa, status, net_payable,
                verified_at, spm_deadline_at, idempotency_key
         FROM disbursements
         WHERE id = $1 AND deleted_at IS NULL
         LIMIT 1`,
        [id],
      );
      return res.rows[0] ? mapRow(res.rows[0]) : null;
    });
  }

  async findByIdempotencyKey(ctx: TenantContext, key: string): Promise<DisbursementRecord | null> {
    return this.runner.runInTenantTransaction(ctx, async (client) => {
      const res = await client.query<DisbursementRow>(
        `SELECT id, opd_id, tahun_anggaran, paket_id, has_kpa, status, net_payable,
                verified_at, spm_deadline_at, idempotency_key
         FROM disbursements
         WHERE idempotency_key = $1 AND deleted_at IS NULL
         LIMIT 1`,
        [key],
      );
      return res.rows[0] ? mapRow(res.rows[0]) : null;
    });
  }

  async returnForChecklistFix(
    ctx: TenantContext,
    id: string,
    checklist: ChecklistPayload,
    notes: string,
  ): Promise<DisbursementRecord> {
    return this.runner.runInTenantTransaction(ctx, async (client) => {
      const res = await client.query<DisbursementRow>(
        `UPDATE disbursements
         SET status = 'SPP_RETURNED',
             checklist_json = $2::jsonb,
             return_notes = $3,
             updated_at = NOW()
         WHERE id = $1 AND deleted_at IS NULL
         RETURNING id, opd_id, tahun_anggaran, paket_id, has_kpa, status, net_payable,
                   verified_at, spm_deadline_at, idempotency_key`,
        [id, JSON.stringify(checklist), notes],
      );
      if (!res.rows[0]) throw new Error("DISBURSEMENT_NOT_FOUND");
      return mapRow(res.rows[0]);
    });
  }

  async markVerifiedReadySpm(
    ctx: TenantContext,
    params: {
      id: string;
      checklist: ChecklistPayload;
      verifiedAt: string;
      spmDeadlineAt: string;
      idempotencyKey: string;
    },
  ): Promise<DisbursementRecord> {
    return this.runner.runInTenantTransaction(ctx, async (client) => {
      const res = await client.query<DisbursementRow>(
        `UPDATE disbursements
         SET status = 'VERIFIED_READY_SPM',
             checklist_json = $2::jsonb,
             verified_at = $3::timestamptz,
             spm_deadline_at = $4::timestamptz,
             idempotency_key = COALESCE(idempotency_key, $5),
             updated_at = NOW()
         WHERE id = $1 AND deleted_at IS NULL
         RETURNING id, opd_id, tahun_anggaran, paket_id, has_kpa, status, net_payable,
                   verified_at, spm_deadline_at, idempotency_key`,
        [
          params.id,
          JSON.stringify(params.checklist),
          params.verifiedAt,
          params.spmDeadlineAt,
          params.idempotencyKey,
        ],
      );
      if (!res.rows[0]) throw new Error("DISBURSEMENT_NOT_FOUND");
      return mapRow(res.rows[0]);
    });
  }

  async appendAudit(entry: {
    ctx: TenantContext;
    userId: string;
    roleCode: string;
    action: string;
    entityId: string;
    afterData: Record<string, unknown>;
  }): Promise<void> {
    await this.runner.runInTenantTransaction(entry.ctx, async (client) => {
      await client.query(
        `INSERT INTO audit_logs (
          id, opd_id, tahun_anggaran, user_id, role_code, action, entity_type, entity_id, after_data
        ) VALUES ($1, $2, $3, $4, $5, $6, 'disbursement', $7, $8::jsonb)`,
        [
          randomUUID(),
          entry.ctx.opdId,
          entry.ctx.tahunAnggaran,
          entry.userId,
          entry.roleCode,
          entry.action,
          entry.entityId,
          JSON.stringify(entry.afterData),
        ],
      );
    });
  }
}