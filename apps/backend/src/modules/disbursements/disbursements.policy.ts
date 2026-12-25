import { resolveSignatoryRole, resolveVerifierRole, type DisbursementStatus } from "@sipantau/shared";

export function assertCanVerifySpp(actorRole: string, hasKpa: boolean): void {
  const required = resolveVerifierRole(hasKpa);
  if (actorRole !== required) {
    throw new Error(`FORBIDDEN_VERIFIER: Diperlukan peran ${required}.`);
  }
}

export function assertCanSignSpm(actorRole: string, hasKpa: boolean, status: DisbursementStatus): void {
  const required = resolveSignatoryRole(hasKpa);
  if (actorRole !== required) {
    throw new Error(`FORBIDDEN_SIGNATORY: Penandatangan SPM-LS wajib ${required}.`);
  }
  if (status !== "VERIFIED_READY_SPM") {
    throw new Error("SPM_LOCKED: Tanda tangan PA/KPA terkunci sebelum verifikasi PPK lengkap.");
  }
}