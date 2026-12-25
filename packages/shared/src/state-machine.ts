export type ProgressStatus =
  | "DRAFT"
  | "REVIEW_KONSULTAN"
  | "REVIEW_TIM_TEKNIS"
  | "REVIEW_PPTK"
  | "APPROVED_PPKOM"
  | "REJECTED_REVISION";

export type DisbursementStatus =
  | "SPP_DRAFT"
  | "PENDING_PPK_VERIFICATION"
  | "RETURNED_FOR_CHECKLIST_FIX"
  | "VERIFIED_READY_SPM"
  | "SPM_SIGNED";

export const resolveVerifierRole = (hasKpa: boolean) => (hasKpa ? "PPK_UNIT" : "PPK_SKPD");
export const resolveSignatoryRole = (hasKpa: boolean) => (hasKpa ? "KPA" : "PA");
export const canSignSpmDraft = (status: DisbursementStatus) => status === "VERIFIED_READY_SPM";