import type { LockedPhotoRecord } from "../capture/lockedCamera.js";

export interface SyncTransport {
  uploadEvidence(record: LockedPhotoRecord, idempotencyKey: string): Promise<{ accepted: boolean }>;
}

export async function flushOfflineQueue(
  records: LockedPhotoRecord[],
  transport: SyncTransport,
): Promise<{ syncedIds: string[]; failedIds: string[] }> {
  const syncedIds: string[] = [];
  const failedIds: string[] = [];

  for (const record of records) {
    const idempotencyKey = `mobile:${record.localId}:${record.sha256Hex}`;
    try {
      const res = await transport.uploadEvidence(record, idempotencyKey);
      if (res.accepted) syncedIds.push(record.localId);
      else failedIds.push(record.localId);
    } catch {
      failedIds.push(record.localId);
    }
  }

  return { syncedIds, failedIds };
}