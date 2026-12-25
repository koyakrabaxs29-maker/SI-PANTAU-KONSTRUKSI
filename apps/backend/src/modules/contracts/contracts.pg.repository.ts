import { randomUUID } from "node:crypto";
import type { PgTenantContextRunner } from "../../db/pg-tenant-context.runner.js";
import type { TenantContext } from "../disbursements/disbursements.repository.js";
import type { ContractsRepository } from "./contracts.service.js";
import type { AddendumProposalInput, ContractSnapshot } from "./contracts.schema.js";

interface ContractRow {
  id: string;
  paket_id: string;
  initial_contract_value: string | number;
  approved_addendum_value: string | number;
  advance_payment_pct: string | number;
  retention_pct: string | number;
}

export class PgContractsRepository implements ContractsRepository {
  constructor(private readonly runner: PgTenantContextRunner) {}

  async getByPaketId(ctx: TenantContext, paketId: string): Promise<ContractSnapshot | null> {
    return this.runner.runInTenantTransaction(ctx, async (client) => {
      const res = await client.query<ContractRow>(
        `SELECT id, paket_id, initial_contract_value, approved_addendum_value,
                advance_payment_pct, retention_pct
         FROM contracts
         WHERE paket_id = $1 AND deleted_at IS NULL
         LIMIT 1`,
        [paketId],
      );
      const row = res.rows[0];
      if (!row) return null;
      return {
        contractId: row.id,
        paketId: row.paket_id,
        initialContractValue: Number(row.initial_contract_value),
        approvedAddendumValue: Number(row.approved_addendum_value),
        advancePaymentPct: Number(row.advance_payment_pct),
        retentionPct: Number(row.retention_pct),
      };
    });
  }

  async saveAddendumDraft(
    ctx: TenantContext,
    proposal: AddendumProposalInput,
  ): Promise<{ addendumId: string; status: "DRAFT" }> {
    return this.runner.runInTenantTransaction(ctx, async (client) => {
      const addendumId = randomUUID();
      await client.query(
        `INSERT INTO contract_addendums (
          id, opd_id, tahun_anggaran, contract_id, reason_code, delta_value, justification, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'DRAFT')`,
        [
          addendumId,
          ctx.opdId,
          ctx.tahunAnggaran,
          proposal.contractId,
          proposal.reasonCode,
          proposal.deltaValue,
          proposal.justification,
        ],
      );
      return { addendumId, status: "DRAFT" };
    });
  }
}