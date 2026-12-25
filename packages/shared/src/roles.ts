export const ROLE_CODES = [
  "KONTRAKTOR", "KONSULTAN", "TIM_TEKNIS", "PPTK", "PPKOM",
  "BENDAHARA", "PPK_SKPD", "PPK_UNIT", "PA", "KPA", "AUDITOR_READONLY"
] as const;
export type RoleCode = (typeof ROLE_CODES)[number];
export const EXTERNAL_ROLES: ReadonlySet<RoleCode> = new Set(["KONTRAKTOR", "KONSULTAN"]);
export const FINANCE_ROLES: ReadonlySet<RoleCode> = new Set(["BENDAHARA", "PPK_SKPD", "PPK_UNIT", "PA", "KPA"]);