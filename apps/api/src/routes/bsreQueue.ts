// [Oultra29] Kontrak handler antrean BSrE untuk @sipantau/api
import type { DisbursementStatus } from '@sipantau/shared';

export interface BsreQueueItem {
  id: string;
  packageCode: string;
  status: DisbursementStatus;
  requestedAtIso: string;
}

export function listBsreQueue(): BsreQueueItem[] {
  return [
    {
      id: 'spm-001',
      packageCode: 'KRM-SDA-2026-01',
      status: 'VERIFIED_READY_SPM',
      requestedAtIso: new Date().toISOString(),
    },
  ];
}