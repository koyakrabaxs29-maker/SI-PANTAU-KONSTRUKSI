import type { TenantContext } from "../disbursements/disbursements.repository.js";
import { assertBaWeightAligned, type BeritaAcaraDraft } from "./ba.schema.js";

export interface BeritaAcaraRepository {
  saveDraft(ctx: TenantContext, draft: BeritaAcaraDraft): Promise<BeritaAcaraDraft>;
  markValidated(ctx: TenantContext, baId: string, validatorRole: "PPKOM" | "PPK_SKPD" | "PPK_UNIT"): Promise<BeritaAcaraDraft>;
}

export class BeritaAcaraService {
  constructor(private readonly repo: BeritaAcaraRepository) {}

  async createDraft(ctx: TenantContext, draft: BeritaAcaraDraft) {
    assertBaWeightAligned(draft);
    return this.repo.saveDraft(ctx, draft);
  }

  async validateDraft(ctx: TenantContext, baId: string, validatorRole: "PPKOM" | "PPK_SKPD" | "PPK_UNIT") {
    return this.repo.markValidated(ctx, baId, validatorRole);
  }
}