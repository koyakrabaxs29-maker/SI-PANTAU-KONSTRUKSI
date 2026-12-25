export type BsreJobStatus =
  | "QUEUED"
  | "CIRCUIT_COOLDOWN"
  | "SIGNED_LOCKED"
  | "FAILED";

export interface BsreQueueItem {
  jobId: string;
  documentCode: string;
  signerRole: "PPK_SKPD" | "PPK_UNIT" | "PA" | "KPA";
  status: BsreJobStatus;
  sourceSha256Prefix: string;
  lockedSha256Prefix?: string;
  updatedAt: string;
}

const BSRE_BADGE_MAP: Record<BsreJobStatus, { label: string; cls: string }> = {
  QUEUED: { label: "DALAM ANTREAN", cls: "border-amber-300 bg-amber-50 text-amber-800" },
  CIRCUIT_COOLDOWN: { label: "COOLDOWN BSrE", cls: "border-red-300 bg-red-50 text-red-800" },
  SIGNED_LOCKED: { label: "TERKUNCI SHA-256", cls: "border-emerald-300 bg-emerald-50 text-emerald-800" },
  FAILED: { label: "GAGAL TTE", cls: "border-red-300 bg-red-50 text-red-800" },
};

export function BsreQueueTable({
  items,
  onRetryJob,
}: {
  items: BsreQueueItem[];
  onRetryJob?: (jobId: string) => void;
}) {
  return (
    <section
      aria-label="Antrean TTE BSrE"
      className="overflow-hidden rounded-lg border border-slate-300 bg-white"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-slate-900">Antrean Tanda Tangan Elektronik (BSrE)</h2>
        <span className="sp-tabular text-xs text-slate-600">{items.length} dokumen</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2 font-semibold">Dokumen</th>
              <th className="px-3 py-2 font-semibold">Penandatangan</th>
              <th className="px-3 py-2 font-semibold">Status</th>
              <th className="px-3 py-2 font-semibold">Hash SHA-256</th>
              <th className="px-3 py-2 font-semibold">Update</th>
              <th className="px-3 py-2 text-right font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {items.map((item) => {
              const badge = BSRE_BADGE_MAP[item.status];
              const canRetry = item.status === "FAILED" || item.status === "CIRCUIT_COOLDOWN";
              return (
                <tr key={item.jobId} className="hover:bg-slate-50/80">
                  <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">
                    {item.documentCode}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">{item.signerRole}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </td>
                  <td className="sp-tabular whitespace-nowrap px-3 py-2 text-slate-600">
                    {item.lockedSha256Prefix ?? item.sourceSha256Prefix}
                  </td>
                  <td className="sp-tabular whitespace-nowrap px-3 py-2 text-slate-600">{item.updatedAt}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <button
                      type="button"
                      disabled={!canRetry || !onRetryJob}
                      onClick={() => onRetryJob?.(item.jobId)}
                      className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}