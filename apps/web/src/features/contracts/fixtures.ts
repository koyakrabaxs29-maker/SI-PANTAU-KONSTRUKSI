// [Oultra29] Fixture fallback modul kontrak PPK (mode offline/dev)
export interface PpkContractRow {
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

export const FALLBACK_CONTRACTS: PpkContractRow[] = [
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