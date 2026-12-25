import { useCallback, useEffect, useRef, useState } from "react";
import type { BsreQueueItem } from "../components/BsreQueueTable.js";
import {
  fetchBsreQueue,
  retryBsreSigningJob,
  type RetryBsreJobInput,
  type TenantRequestScope,
} from "../api/bsreQueue.api.js";

export interface UseBsreQueueOptions {
  baseUrl: string;
  scope: TenantRequestScope;
  pollIntervalMs?: number;
}

export function useBsreQueue({ baseUrl, scope, pollIntervalMs = 15_000 }: UseBsreQueueOptions) {
  const [items, setItems] = useState<BsreQueueItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [retryingJobId, setRetryingJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      setError(null);
      const rows = await fetchBsreQueue(scope, { baseUrl, signal: controller.signal });
      setItems(rows);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Gagal memuat antrean TTE BSrE.");
    } finally {
      setLoading(false);
    }
  }, [baseUrl, scope]);

  useEffect(() => {
    void refresh();
    if (pollIntervalMs <= 0) return;

    const timer = window.setInterval(() => {
      void refresh();
    }, pollIntervalMs);

    return () => {
      window.clearInterval(timer);
      abortRef.current?.abort();
    };
  }, [refresh, pollIntervalMs]);

  const retryJob = useCallback(
    async (input: RetryBsreJobInput) => {
      setRetryingJobId(input.jobId);
      setError(null);

      // Tandai sementara sebagai CIRCUIT_COOLDOWN/QUEUED saat proses retry berjalan
      setItems((prev) =>
        prev.map((item) =>
          item.jobId === input.jobId
            ? { ...item, status: "QUEUED", updatedAt: new Date().toISOString().slice(0, 16).replace("T", " ") }
            : item,
        ),
      );

      try {
        const res = await retryBsreSigningJob(scope, input, { baseUrl });
        setItems((prev) =>
          prev.map((item) =>
            item.jobId === input.jobId
              ? {
                  ...item,
                  status: res.data.status,
                  lockedSha256Prefix: res.data.lockedSha256Prefix ?? item.lockedSha256Prefix,
                  updatedAt: res.data.updatedAt,
                }
              : item,
          ),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Retry TTE BSrE gagal.");
        await refresh();
      } finally {
        setRetryingJobId(null);
      }
    },
    [baseUrl, scope, refresh],
  );

  return {
    items,
    loading,
    retryingJobId,
    error,
    refresh,
    retryJob,
  };
}