import { useMemo, useState } from "react";
import type { DisbursementStatus } from "@sipantau/shared";
import { BsreQueueTable, type BsreQueueItem } from "../../signing/components/BsreQueueTable.js";

export interface ConstructionPackageRow {
  paketId: string;
  paketCode: string;
  paketName: string;
  contractorName: string;
  terminLabel: string;
  plannedPct: number;
  actualPct: number;
  netPayableFormatted: string;
  disbursementStatus: DisbursementStatus;
}

const STATUS_STYLE: Partial<Record<DisbursementStatus | "SPP_RETURNED", string>> = {
  SPP_DRAFT: "border-slate-300 bg-slate-100 text-slate-700",
  SPP_RETURNED: "border-amber-300 bg-amber-50 text-amber-800",
  VERIFIED_READY_SPM: "border-emerald-300 bg-emerald-50 text-emerald-800",
  SPM_SIGNED: "border-blue-300 bg-blue-50 text-blue-800",
};

export function ConstructionPackagesPage({
  packages,
  bsreQueue,
  onSelectPackage,
  onRetryBsreJob,
}: {
  packages: ConstructionPackageRow[];
  bsreQueue: BsreQueueItem[];
  onSelectPackage?: (paketId: string) => void;
  onRetryBsreJob?: (jobId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | DisbursementStatus>("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return packages.filter((pkg) => {
      const matchStatus = statusFilter === "ALL" || pkg.disbursementStatus === statusFilter;
      const matchQuery =
        !q ||
        pkg.paketCode.toLowerCase().includes(q) ||
        pkg.paketName.toLowerCase().includes(q) ||
        pkg.contractorName.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [packages, query, statusFilter]);

  const criticalCount = useMemo(
    () => packages.filter((p) => p.actualPct - p.plannedPct <= -10).length,
    [packages],
  );

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Pengendalian Fisik & Pencairan
          </div>
          <h1 className="text-lg font-bold text-slate-900">Daftar Paket Konstruksi & Termin</h1>
        </div>
        <div className="grid grid-cols-3 gap-2 text-right text-xs">
          <div className="rounded border border-slate-300 bg-white px-3 py-2">
            <div className="text-slate-500">Total Paket</div>
            <div className="sp-tabular text-sm font-bold text-slate-900">{packages.length}</div>
          </div>
          <div className="rounded border border-red-300 bg-red-50 px-3 py-2">
            <div className="text-red-700">Deviasi Kritis</div>
            <div className="sp-tabular text-sm font-bold text-red-800">{criticalCount}</div>
          </div>
          <div className="rounded border border-amber-300 bg-amber-50 px-3 py-2">
            <div className="text-amber-700">Antrean TTE</div>
            <div className="sp-tabular text-sm font-bold text-amber-800">{bsreQueue.length}</div>
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kode paket, nama pekerjaan, atau penyedia..."
          className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 sm:w-80"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "ALL" | DisbursementStatus)}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
        >
          <option value="ALL">Semua Status Termin</option>
          <option value="SPP_DRAFT">SPP_DRAFT</option>
          <option value="SPP_RETURNED">SPP_RETURNED</option>
          <option value="VERIFIED_READY_SPM">VERIFIED_READY_SPM</option>
          <option value="SPM_SIGNED_BSRE">SPM_SIGNED_BSRE</option>
        </select>
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-300 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Paket</th>
                <th className="px-3 py-2 font-semibold">Penyedia</th>
                <th className="px-3 py-2 font-semibold">Termin</th>
                <th className="px-3 py-2 font-semibold">Rencana / Realisasi</th>
                <th className="px-3 py-2 font-semibold">Nilai Bersih</th>
                <th className="px-3 py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filtered.map((pkg) => {
                const variance = Number((pkg.actualPct - pkg.plannedPct).toFixed(2));
                const isCritical = variance <= -10;
                return (
                  <tr
                    key={pkg.paketId}
                    onClick={() => onSelectPackage?.(pkg.paketId)}
                    className="cursor-pointer hover:bg-slate-50/90"
                  >
                    <td className="px-3 py-2">
                      <div className="font-semibold text-slate-900">{pkg.paketCode}</div>
                      <div className="text-slate-600">{pkg.paketName}</div>
                    </td>
                    <td className="px-3 py-2 text-slate-700">{pkg.contractorName}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-medium">{pkg.terminLabel}</td>
                    <td className="sp-tabular whitespace-nowrap px-3 py-2">
                      <span>{pkg.plannedPct}% / {pkg.actualPct}%</span>
                      <span
                        className={`ml-2 font-semibold ${
                          isCritical ? "text-red-700" : "text-emerald-700"
                        }`}
                      >
                        ({variance > 0 ? `+${variance}%` : `${variance}%`})
                      </span>
                    </td>
                    <td className="sp-tabular whitespace-nowrap px-3 py-2 font-semibold text-slate-900">
                      {pkg.netPayableFormatted}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                          (STATUS_STYLE[pkg.disbursementStatus] ?? "border-slate-300 bg-slate-100 text-slate-700")
                        }`}
                      >
                        {pkg.disbursementStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <BsreQueueTable items={bsreQueue} onRetryJob={onRetryBsreJob} />
    </div>
  );
}