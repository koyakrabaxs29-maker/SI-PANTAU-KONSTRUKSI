import type { LockedPhotoRecord } from "../capture/lockedCamera.js";
import type { EncryptedStoreDriver } from "../storage/encryptedQueueStore.js";
import type { SyncTransport } from "./offlineQueue.js";

export type QueueSyncStatus =
  | "QUEUED_OFFLINE"
  | "SYNCING"
  | "SYNCED"
  | "FAILED_RETRYABLE"
  | "DEAD_LETTER";

export interface SyncQueueMeta {
  localId: string;
  status: QueueSyncStatus;
  retryCount: number;
  nextAttemptAtMs: number;
  lastError?: string;
}

export interface SyncWorkerConfig {
  batchSize?: number;
  maxRetries?: number;
  baseBackoffMs?: number;
  maxBackoffMs?: number;
}

export interface SyncWorkerStoreDriver extends EncryptedStoreDriver {
  getMeta(localId: string): Promise<SyncQueueMeta>;
  saveMeta(meta: SyncQueueMeta): Promise<void>;
}

export function computeBackoffDelayMs(
  retryCount: number,
  baseBackoffMs = 2_000,
  maxBackoffMs = 120_000,
): number {
  const exponent = Math.max(0, retryCount - 1);
  return Math.min(maxBackoffMs, baseBackoffMs * 2 ** exponent);
}

export class OfflineSyncWorker {
  private readonly batchSize: number;
  private readonly maxRetries: number;
  private readonly baseBackoffMs: number;
  private readonly maxBackoffMs: number;

  constructor(
    private readonly store: SyncWorkerStoreDriver,
    private readonly transport: SyncTransport,
    config: SyncWorkerConfig = {},
  ) {
    this.batchSize = config.batchSize ?? 20;
    this.maxRetries = config.maxRetries ?? 5;
    this.baseBackoffMs = config.baseBackoffMs ?? 2_000;
    this.maxBackoffMs = config.maxBackoffMs ?? 120_000;
  }

  async runOnce(nowMs = Date.now()): Promise<{
    synced: string[];
    retryable: string[];
    deadLetter: string[];
    skippedBackoff: string[];
  }> {
    const synced: string[] = [];
    const retryable: string[] = [];
    const deadLetter: string[] = [];
    const skippedBackoff: string[] = [];

    const pending: LockedPhotoRecord[] = await this.store.listPending(this.batchSize);

    for (const record of pending) {
      const meta = await this.store.getMeta(record.localId);
      if (meta.status === "DEAD_LETTER") {
        deadLetter.push(record.localId);
        continue;
      }
      if (meta.nextAttemptAtMs > nowMs) {
        skippedBackoff.push(record.localId);
        continue;
      }

      await this.store.saveMeta({
        ...meta,
        status: "SYNCING",
      });

      const idempotencyKey = `mobile:${record.localId}:${record.sha256Hex}`;

      try {
        const res = await this.transport.uploadEvidence(record, idempotencyKey);
        if (!res.accepted) {
          throw new Error("SERVER_REJECTED_EVIDENCE");
        }

        await this.store.markSynced(record.localId);
        await this.store.saveMeta({
          ...meta,
          status: "SYNCED",
          nextAttemptAtMs: nowMs,
          lastError: undefined,
        });
        synced.push(record.localId);
      } catch (err) {
        const nextRetry = meta.retryCount + 1;
        const message = err instanceof Error ? err.message : "SYNC_ERROR";

        if (nextRetry >= this.maxRetries) {
          await this.store.saveMeta({
            ...meta,
            status: "DEAD_LETTER",
            retryCount: nextRetry,
            nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
            lastError: message,
          });
          deadLetter.push(record.localId);
        } else {
          const delayMs = computeBackoffDelayMs(
            nextRetry,
            this.baseBackoffMs,
            this.maxBackoffMs,
          );
          await this.store.saveMeta({
            ...meta,
            status: "FAILED_RETRYABLE",
            retryCount: nextRetry,
            nextAttemptAtMs: nowMs + delayMs,
            lastError: message,
          });
          retryable.push(record.localId);
        }
      }
    }

    return { synced, retryable, deadLetter, skippedBackoff };
  }
}