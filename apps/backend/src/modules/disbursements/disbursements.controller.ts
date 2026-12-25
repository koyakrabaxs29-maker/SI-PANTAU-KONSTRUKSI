import type { DisbursementsService } from "./disbursements.service.js";
import type { TenantContext } from "./disbursements.repository.js";
import type { SignSpmInput, VerifyDisbursementInput } from "./disbursements.schema.js";

export class DisbursementsController {
  constructor(private readonly service: DisbursementsService) {}

  async handleVerify(ctx: TenantContext, body: VerifyDisbursementInput) {
    const data = await this.service.verifySpp(ctx, body);
    return { statusCode: 200, data };
  }

  async handleSignSpm(ctx: TenantContext, body: SignSpmInput) {
    const data = await this.service.requestSpmSigning(ctx, body);
    return { statusCode: 202, data };
  }
}