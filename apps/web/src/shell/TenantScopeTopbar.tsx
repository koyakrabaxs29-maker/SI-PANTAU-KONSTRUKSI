import type { RoleCode } from "@sipantau/shared";
import { RoleBadge } from "../features/disbursements/components/RoleBadge.js";

export interface TenantScopeState {
  opdName: string;
  opdId: string;
  tahunAnggaran: number;
  isAuditorReadOnly?: boolean;
  actorRole: RoleCode;
}

export function TenantScopeTopbar({
  scope,
  availableYears = [2025, 2026],
  onChangeFiscalYear,
}: {
  scope: TenantScopeState;
  availableYears?: number[];
  onChangeFiscalYear?: (year: number) => void;
}) {
  return (
    <header className="sp-topbar flex flex-wrap items-center justify-between gap-3 px-5 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Kabupaten Karimun · Scope RLS
          </div>
          <div className="text-sm font-semibold text-slate-900">{scope.opdName}</div>
        </div>

        <label className="flex items-center gap-1.5 rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs text-slate-700">
          <span>TA</span>
          <select
            className="sp-tabular bg-transparent font-semibold text-slate-900 focus:outline-none"
            value={scope.tahunAnggaran}
            onChange={(e) => onChangeFiscalYear?.(Number(e.target.value))}
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </label>

        {scope.isAuditorReadOnly ? (
          <span className="rounded border border-blue-300 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
            AUDIT READ-ONLY
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden text-[11px] text-slate-500 md:inline">OPD ID: {scope.opdId}</span>
        <RoleBadge role={scope.actorRole} />
      </div>
    </header>
  );
}