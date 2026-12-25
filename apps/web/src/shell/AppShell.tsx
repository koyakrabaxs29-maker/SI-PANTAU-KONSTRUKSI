import type { ReactNode } from "react";
import { APP_IDENTITY } from "@sipantau/shared";
import { TenantScopeTopbar, type TenantScopeState } from "./TenantScopeTopbar.js";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  active?: boolean;
}

export function AppShell({
  scope,
  navItems,
  availableYears,
  onChangeFiscalYear,
  children,
}: {
  scope: TenantScopeState;
  navItems: NavItem[];
  availableYears?: number[];
  onChangeFiscalYear?: (year: number) => void;
  children: ReactNode;
}) {
  return (
    <div className="sp-shell">
      <aside className="sp-sidebar flex flex-col justify-between p-4" aria-label="Navigasi Utama">
        <div className="space-y-6">
          <div className="border-b border-white/15 pb-3">
            <div className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
              {APP_IDENTITY.region}
            </div>
            <div className="mt-1 text-base font-bold tracking-tight text-white">
              {APP_IDENTITY.name}
            </div>
            <div className="text-[11px] text-slate-300">{`Provinsi ${APP_IDENTITY.province} · Lintas OPD`}</div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={`block rounded px-3 py-2 text-sm transition-colors ${
                  item.active
                    ? "bg-white/15 font-semibold text-white"
                    : "text-slate-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/15 pt-3 text-[11px] text-slate-300">
          <div>Isolasi: PostgreSQL RLS</div>
          <div className="opacity-75">Kepatuhan PP 12/2019 · BSrE</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <TenantScopeTopbar
          scope={scope}
          availableYears={availableYears}
          onChangeFiscalYear={onChangeFiscalYear}
        />
        <main className="min-w-0 flex-1 p-5">{children}</main>
      </div>
    </div>
  );
}