import type { LockedPhotoRecord } from "../capture/lockedCamera.js";

export interface EncryptedStoreDriver {
  upsertRecord(record: LockedPhotoRecord): Promise<void>;
  listPending(limit?: number): Promise<LockedPhotoRecord[]>;
  markSynced(localId: string): Promise<void>;
}

export class EncryptedQueueStore {
  constructor(private readonly driver: EncryptedStoreDriver) {}

  async enqueuePhoto(record: LockedPhotoRecord): Promise<void> {
    await this.driver.upsertRecord({ ...record, syncState: "QUEUED_OFFLINE" });
  }

  async getBatchForSync(limit = 20): Promise<LockedPhotoRecord[]> {
    return this.driver.listPending(limit);
  }

  async confirmSynced(localId: string): Promise<void> {
    await this.driver.markSynced(localId);
  }
}