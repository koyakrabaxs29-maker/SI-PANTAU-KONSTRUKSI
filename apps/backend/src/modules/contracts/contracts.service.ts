import type { TenantContext } from "../disbursements/disbursements.repository.js";
import { computeEffectiveContractValue, type AddendumProposalInput, type ContractSnapshot } from "./contracts.schema.js";

export interface ContractsRepository {
  getByPaketId(ctx: TenantContext, paketId: string): Promise<ContractSnapshot | null>;
  saveAddendumDraft(ctx: TenantContext, proposal: AddendumProposalInput): Promise<{ addendumId: string; status: "DRAFT" }>;
}

export class ContractsService {
  constructor(private readonly repo: ContractsRepository) {}

  async getEffectiveValue(ctx: TenantContext, paketId: string): Promise<number | null> {
    const snap = await this.repo.getByPaketId(ctx, paketId);
    if (!snap) return null;
    return computeEffectiveContractValue(snap);
  }

  async proposeAddendum(ctx: TenantContext, proposal: AddendumProposalInput) {
    if (!proposal.justification.trim()) {
      throw new Error("ADDENDUM_JUSTIFICATION_REQUIRED: Justifikasi teknis adendum wajib diisi.");
    }
    return this.repo.saveAddendumDraft(ctx, proposal);
  }
}