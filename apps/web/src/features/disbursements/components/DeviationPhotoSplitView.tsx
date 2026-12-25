export interface GeoPhoto {
  id: string;
  url: string;
  lat: number;
  lng: number;
  capturedAt: string;
}

export function DeviationPhotoSplitView({
  plannedPct,
  actualPct,
  photos,
}: {
  plannedPct: number;
  actualPct: number;
  photos: GeoPhoto[];
}) {
  const deviation = Number((actualPct - plannedPct).toFixed(2));
  const isBehind = deviation < -5;
  return (
    <section
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      aria-label="Rencana vs Realisasi"
    >
      <div className="rounded-lg border p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Kurva & Deviasi Fisik</h3>
          <span
            className={`rounded px-2 py-1 text-xs font-medium ${isBehind ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800"}`}
          >
            Deviasi: {deviation > 0 ? `+${deviation}%` : `${deviation}%`}
          </span>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-slate-500">Rencana</dt>
            <dd className="font-mono">{plannedPct}%</dd>
          </div>
          <div>
            <dt className="text-slate-500">Realisasi</dt>
            <dd className="font-mono">{actualPct}%</dd>
          </div>
        </dl>
      </div>
      <div className="grid grid-cols-2 gap-3 rounded-lg border p-4">
        {photos.map((p) => (
          <figure key={p.id} className="overflow-hidden rounded border">
            <img
              src={p.url}
              alt={`Bukti geotag ${p.capturedAt}`}
              className="h-36 w-full object-cover"
            />
            <figcaption className="p-2 text-[11px] text-slate-600">
              {p.lat.toFixed(5)}, {p.lng.toFixed(5)} · {p.capturedAt}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
