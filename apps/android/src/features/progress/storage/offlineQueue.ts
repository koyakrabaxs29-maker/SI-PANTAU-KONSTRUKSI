export interface QueuedReportItem {
  idempotencyKey: string;
  packageId: string;
  payloadEncrypted: string;
  createdAtIso: string;
}

export async function enqueueOfflineReport(_item: QueuedReportItem): Promise<void> {
  throw new Error("NOT_IMPLEMENTED: simpan ke expo-sqlite terenkripsi (AES/SQLCipher).");
}