export interface AuditTrailRow {
  id: string;
  createdAt: string;
  actorUserId: string;
  roleCode: string;
  action: string;
  entityId: string;
  summary?: string;
}

export function ReadOnlyAuditTable({
  rows,
  emptyMessage = "Belum ada jejak audit pada scope OPD / Tahun Anggaran ini.",
}: {
  rows: AuditTrailRow[];
  emptyMessage?: string;
}) {
  return (
    <section
      aria-label="Tabel Audit Trail Read-Only"
      className="overflow-hidden rounded-lg border border-slate-300 bg-white"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-slate-900">Jejak Audit Append-Only</h2>
        <span className="rounded border border-blue-300 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
          READ-ONLY
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2 font-semibold">Waktu</th>
              <th className="px-3 py-2 font-semibold">Aksi</th>
              <th className="px-3 py-2 font-semibold">Peran</th>
              <th className="px-3 py-2 font-semibold">Entitas</th>
              <th className="px-3 py-2 font-semibold">Ringkasan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/80">
                  <td className="sp-tabular whitespace-nowrap px-3 py-2 text-slate-600">{row.createdAt}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{row.action}</td>
                  <td className="whitespace-nowrap px-3 py-2">{row.roleCode}</td>
                  <td className="sp-tabular whitespace-nowrap px-3 py-2 text-slate-600">{row.entityId}</td>
                  <td className="px-3 py-2 text-slate-700">{row.summary ?? row.actorUserId}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}