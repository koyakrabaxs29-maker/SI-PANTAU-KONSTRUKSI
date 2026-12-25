export interface ChecklistPayload {
  contractOrAddendum: boolean;
  performanceGuarantee: boolean;
  validatedProgressReport: boolean;
  paymentMinutesBa: boolean;
  taxInvoice: boolean;
  contractorBankAccount: boolean;
}

export interface VerifyDisbursementInput {
  disbursementId: string;
  idempotencyKey: string;
  actorUserId: string;
  actorRole: "PPK_SKPD" | "PPK_UNIT";
  hasKpa: boolean;
  checklist: ChecklistPayload;
  notes?: string;
}

export interface SignSpmInput {
  disbursementId: string;
  idempotencyKey: string;
  actorUserId: string;
  actorRole: "PA" | "KPA";
  hasKpa: boolean;
  sptjmAccepted: boolean;
}

export function isChecklistComplete(c: ChecklistPayload): boolean {
  return (
    c.contractOrAddendum &&
    c.performanceGuarantee &&
    c.validatedProgressReport &&
    c.paymentMinutesBa &&
    c.taxInvoice &&
    c.contractorBankAccount
  );
}