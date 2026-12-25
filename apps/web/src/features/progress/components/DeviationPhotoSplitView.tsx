export interface PhotoEvidenceFrame {
  url: string;
  label: string;
  capturedAtIso?: string;
  coords?: string;
  sha256Prefix?: string;
}

export function DeviationPhotoSplitView({
  planFrame,
  fieldFrame,
  variancePct,
  thresholdPct = 10,
}: {
  planFrame: PhotoEvidenceFrame;
  fieldFrame: PhotoEvidenceFrame;
  variancePct: number;
  thresholdPct?: number;
}) {
  const isCritical = variancePct <= -thresholdPct;

  return (
    <section
      aria-label="Perbandingan Foto Rencana vs Lapangan"
      className="rounded-lg border border-slate-300 bg-white p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Split Bukti Rencana vs. Lapangan</h2>
        <span
          className={`sp-tabular rounded border px-2.5 py-0.5 text-xs font-semibold ${
            isCritical
              ? "border-red-300 bg-red-50 text-red-800"
              : "border-emerald-300 bg-emerald-50 text-emerald-800"
          }`}
        >
          Deviasi: {variancePct > 0 ? `+${variancePct}%` : `${variancePct}%`}
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <figure className="overflow-hidden rounded border border-slate-200 bg-slate-50">
          <img
            src={planFrame.url}
            alt={planFrame.label}
            className="h-56 w-full object-cover"
          />
          <figcaption className="border-t border-slate-200 px-3 py-2 text-xs text-slate-700">
            <div className="font-semibold text-slate-900">{planFrame.label}</div>
            {planFrame.capturedAtIso ? <div>Waktu: {planFrame.capturedAtIso}</div> : null}
          </figcaption>
        </figure>

        <figure className="overflow-hidden rounded border border-slate-200 bg-slate-50">
          <img
            src={fieldFrame.url}
            alt={fieldFrame.label}
            className="h-56 w-full object-cover"
          />
          <figcaption className="border-t border-slate-200 px-3 py-2 text-xs text-slate-700">
            <div className="font-semibold text-slate-900">{fieldFrame.label}</div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
              {fieldFrame.coords ? <span>GPS: {fieldFrame.coords}</span> : null}
              {fieldFrame.sha256Prefix ? <span>SHA-256: {fieldFrame.sha256Prefix}</span> : null}
            </div>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}