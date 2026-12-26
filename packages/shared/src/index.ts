// [Oultra29] Kontrak bersama frontend, backend, dan mobile SI-PANTAU KONSTRUKSI
export {
  ROLE_CODES,
  EXTERNAL_ROLES,
  FINANCE_ROLES,
  type RoleCode,
} from './roles.js';

import type { DisbursementStatus } from './state-machine.js';

export {
  type ProgressStatus,
  type DisbursementStatus,
  canSignSpmDraft,
} from './state-machine.js';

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
  PPK_UNIT: 'PPK_UNIT',
  BENDAHARA: 'BENDAHARA',
  PA: 'PA',
  KPA: 'KPA',
} as const;

export type ExtendedDisbursementStatus =
  | DisbursementStatus
  | 'DRAFT'
  | 'SPP_RETURNED'
  | 'DIAJUKAN'
  | 'VERIFIKASI'
  | 'PERLU_REVISI'
  | 'DISETUJUI'
  | 'DITOLAK'
  | 'CAIR';

export function resolveVerifierRole(hasKpaOrRole?: boolean | string | null): 'PPK_SKPD' | 'PPK_UNIT' {
  if (typeof hasKpaOrRole === 'string') {
    const normalized = hasKpaOrRole.trim().toUpperCase();
    if (normalized === 'PPK_UNIT' || normalized === 'PPK_SKPD') {
      return normalized;
    }
  }
  return hasKpaOrRole === true ? 'PPK_UNIT' : 'PPK_SKPD';
}

export function resolveSignatoryRole(hasKpaOrRole?: boolean | string | null): 'PA' | 'KPA' {
  if (typeof hasKpaOrRole === 'string') {
    const normalized = hasKpaOrRole.trim().toUpperCase();
    if (normalized === 'KPA' || normalized === 'PA') {
      return normalized;
    }
  }
  return hasKpaOrRole === true ? 'KPA' : 'PA';
}

export interface ApiHealthResponse {
  status: 'ok';
  service: 'sipantau-api';
  year: number;
}
export { calculateTerminPayment, type TerminCalculationInput } from './finance.js';
