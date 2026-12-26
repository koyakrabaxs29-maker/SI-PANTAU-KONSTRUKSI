// [Oultra29] Endpoint daftar kontrak PPK terfilter opdId & tahunAnggaran
export interface PpkContractRecord {
  id: string;
  opdId: string;
  tahunAnggaran: number;
  activityName: string;
  workPackageName: string;
  contractNumber: string;
  contractDateIso: string;
  contractValueIdr: number;
  executionPeriodDays: number;
  startDateIso: string;
  endDateIso: string;
  contractorName: string;
  supervisorConsultantName: string;
  physicalProgressPct: number;
  financialProgressPct: number;
  status: 'BERJALAN' | 'SERAH_TERIMA_PROVISIONAL' | 'SIAP_SPM' | 'TERKENDALA';
}

const PPK_CONTRACTS_SEED: readonly PpkContractRecord[] = [
  {
    id: 'ctr-krm-2026-001',
    opdId: 'dpupr-karimun',
    tahunAnggaran: 2026,
    activityName: 'Pengelolaan dan Pengembangan Sistem Drainase Perkotaan',
    workPackageName: 'Peningkatan Saluran Drainase Jl. Ahmad Yani Karimun',
    contractNumber: '602/KTR-SDA/DPUPR-KRM/III/2026',
    contractDateIso: '2026-03-12',
    contractValueIdr: 2450000000,
    executionPeriodDays: 180,
    startDateIso: '2026-03-16',
    endDateIso: '2026-09-11',
    contractorName: 'CV Karimun Jaya Konstruksi',
    supervisorConsultantName: 'CV Selat Malaka Rekayasa',
    physicalProgressPct: 84.5,
    financialProgressPct: 72.0,
    status: 'SIAP_SPM',
  },
  {
    id: 'ctr-krm-2026-002',
    opdId: 'dpupr-karimun',
    tahunAnggaran: 2026,
    activityName: 'Penyelenggaraan Jalan Kabupaten/Kota',
    workPackageName: 'Rehabilitasi Perkerasan Jalan Coastal Area Tanjung Balai',
    contractNumber: '620/KTR-BM/DPUPR-KRM/IV/2026',
    contractDateIso: '2026-04-08',
    contractValueIdr: 3820000000,
    executionPeriodDays: 210,
    startDateIso: '2026-04-13',
    endDateIso: '2026-11-08',
    contractorName: 'PT Kundur Mitra Persada',
    supervisorConsultantName: 'PT Riau Archi Konsultan',
    physicalProgressPct: 63.2,
    financialProgressPct: 45.0,
    status: 'BERJALAN',
  },
];

export function listPpkContracts(filters: {
  opdId?: string | null;
  tahunAnggaran?: number | null;
}): PpkContractRecord[] {
  const normalizedOpdId = filters.opdId?.trim().toLowerCase() || null;
  const hasValidYear =
    typeof filters.tahunAnggaran === 'number' &&
    Number.isInteger(filters.tahunAnggaran) &&
    filters.tahunAnggaran >= 2000 &&
    filters.tahunAnggaran <= 2100;

  return PPK_CONTRACTS_SEED.filter((row) => {
    if (normalizedOpdId && row.opdId.toLowerCase() !== normalizedOpdId) return false;
    if (hasValidYear && row.tahunAnggaran !== filters.tahunAnggaran) return false;
    return true;
  }).map((row) => ({ ...row }));
}