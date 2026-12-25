import { DeviationPhotoSplitView, type PhotoEvidenceFrame } from "../components/DeviationPhotoSplitView.js";
import { ReadOnlyAuditTable, type AuditTrailRow } from "../../audit/components/ReadOnlyAuditTable.js";

export interface ConstructionProgressProps {
  paketCode: string;
  paketName: string;
  plannedPct: number;
  actualPct: number;
  contractValueFormatted: string;
  planFrame: PhotoEvidenceFrame;
  fieldFrame: PhotoEvidenceFrame;
  auditRows: AuditTrailRow[];
}

export function ConstructionProgressPage(props: ConstructionProgressProps) {
  const variancePct = Number((props.actualPct - props.plannedPct).toFixed(2));
  const isCritical = variancePct <= -10;

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Paket · {props.paketCode}
          </div>
          <h1 className="text-lg font-bold text-slate-900">{props.paketName}</h1>
        </div>
        <div className="sp-tabular text-right text-xs text-slate-600">
          <div>Nilai Kontrak Efektif</div>
          <div className="text-sm font-semibold text-slate-900">{props.contractValueFormatted}</div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-300 bg-white p-4">
          <div className="text-xs text-slate-500">Rencana Bobot</div>
          <div className="sp-tabular mt-1 text-xl font-bold text-slate-900">{props.plannedPct}%</div>
        </div>
        <div className="rounded-lg border border-slate-300 bg-white p-4">
          <div className="text-xs text-slate-500">Realisasi Fisik</div>
          <div className="sp-tabular mt-1 text-xl font-bold text-slate-900">{props.actualPct}%</div>
        </div>
        <div
          className={`rounded-lg border p-4 ${
            isCritical ? "border-red-300 bg-red-50" : "border-emerald-300 bg-emerald-50"
          }`}
        >
          <div className="text-xs font-medium text-slate-700">Status Deviasi</div>
          <div
            className={`sp-tabular mt-1 text-xl font-bold ${
              isCritical ? "text-red-800" : "text-emerald-800"
            }`}
          >
            {variancePct > 0 ? `+${variancePct}%` : `${variancePct}%`}
          </div>
        </div>
      </section>

      <DeviationPhotoSplitView
        planFrame={props.planFrame}
        fieldFrame={props.fieldFrame}
        variancePct={variancePct}
      />

      <ReadOnlyAuditTable rows={props.auditRows} />
    </div>
  );
}