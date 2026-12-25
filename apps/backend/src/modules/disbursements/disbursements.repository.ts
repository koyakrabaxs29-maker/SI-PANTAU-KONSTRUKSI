import type { DisbursementStatus } from "@sipantau/shared";
import type { ChecklistPayload } from "./disbursements.schema.js";

export interface TenantContext {
  opdId: string;
  tahunAnggaran: number;
  isAuditor?: boolean;
}

export interface DisbursementRecord {
  id: string;
  opdId: string;
  tahunAnggaran: number;
  paketId: string;
  hasKpa: boolean;
  status: DisbursementStatus;
  netPayable: number;
  verifiedAt?: string;
  spmDeadlineAt?: string;
  idempotencyKey?: string;
}

export interface DisbursementsRepository {
  getById(ctx: TenantContext, id: string): Promise<DisbursementRecord | null>;
  findByIdempotencyKey(ctx: TenantContext, key: string): Promise<DisbursementRecord | null>;
  returnForChecklistFix(
    ctx: TenantContext,
    id: string,
    checklist: ChecklistPayload,
    notes: string,
  ): Promise<DisbursementRecord>;
  markVerifiedReadySpm(
    ctx: TenantContext,
    params: {
      id: string;
      checklist: ChecklistPayload;
      verifiedAt: string;
      spmDeadlineAt: string;
      idempotencyKey: string;
    },
  ): Promise<DisbursementRecord>;
  appendAudit(entry: {
    ctx: TenantContext;
    userId: string;
    roleCode: string;
    action: string;
    entityId: string;
    afterData: Record<string, unknown>;
  }): Promise<void>;
}