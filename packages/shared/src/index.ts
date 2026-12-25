// [Oultra29] Kontrak bersama frontend, backend, dan mobile SI-PANTAU KONSTRUKSI
export type NavKey = 'overview' | 'progress' | 'verify' | 'audit' | string;

export const APP_IDENTITY = {
  appName: 'SI-PANTAU KONSTRUKSI',
  regency: 'Kabupaten Karimun',
  province: 'Kepulauan Riau',
  compliance: 'PP 12/2019 · BSrE',
  apiPrefix: '/api/v1',
  auditHeader: 'x-audit-request-id',
} as const;

export const FINANCE_ROLE_CODES = {
  PPK_SKPD: 'PPK_SKPD',
  BENDAHARA_PENGELUARAN: 'BENDAHARA_PENGELUARAN',
  VERIFIKATOR_KEUANGAN: 'VERIFIKATOR_KEUANGAN',
  PA_KPA: 'PA_KPA',
  INSPEKTORAT: 'INSPEKTORAT',
} as const;

export const FINANCE_ROLES = new Set<string>(Object.values(FINANCE_ROLE_CODES));

export type RoleCode =
  | (typeof FINANCE_ROLE_CODES)[keyof typeof FINANCE_ROLE_CODES]
  | string;

export type DisbursementStatus =
  | 'DRAFT'
  | 'SPP_DRAFT'
  | 'SPP_RETURNED'
  | 'DIAJUKAN'
  | 'VERIFIKASI'
  | 'VERIFIED_READY_SPM'
  | 'SPM_SIGNED'
  | 'PERLU_REVISI'
  | 'DISETUJUI'
  | 'DITOLAK'
  | 'CAIR';

export function resolveVerifierRole(hasKpaOrRole?: boolean | string | null): RoleCode {
  if (typeof hasKpaOrRole === 'string' && hasKpaOrRole.trim().length > 0) {
    return hasKpaOrRole.trim();
  }
  return FINANCE_ROLE_CODES.VERIFIKATOR_KEUANGAN;
}

export function resolveSignatoryRole(hasKpaOrRole?: boolean | string | null): RoleCode {
  if (typeof hasKpaOrRole === 'string' && hasKpaOrRole.trim().length > 0) {
    return hasKpaOrRole.trim();
  }
  return hasKpaOrRole === true ? 'KPA' : FINANCE_ROLE_CODES.PA_KPA;
}

export interface ApiHealthResponse {
  status: 'ok';
  service: 'sipantau-api';
  year: number;
}