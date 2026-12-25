export type BeritaAcaraKind = "BA_PROGRESS" | "BAP_PAYMENT" | "BAST_HANDOVER";

export interface BeritaAcaraDraft {
  baId: string;
  paketId: string;
  kind: BeritaAcaraKind;
  terminNumber: number;
  claimedWeightPct: number;
  verifiedWeightPct: number;
  documentSha256: string;
  status: "DRAFT" | "VALIDATED" | "SIGNED_BSRE";
}

export function assertBaWeightAligned(draft: BeritaAcaraDraft): void {
  if (draft.verifiedWeightPct < 0 || draft.verifiedWeightPct > 100) {
    throw new Error("BA_WEIGHT_OUT_OF_RANGE: Bobot terverifikasi harus di antara 0 dan 100.");
  }
  if (draft.verifiedWeightPct < draft.claimedWeightPct) {
    throw new Error("BA_WEIGHT_MISMATCH: Bobot terverifikasi lebih kecil dari klaim penyedia.");
  }
}