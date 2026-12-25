import { useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';

export type NavKey = 'overview' | 'progress' | 'verify' | 'audit' | string;

const APP_IDENTITY = {
  province: 'Kepulauan Riau',
  regency: 'Kabupaten Karimun',
  appName: 'SI-PANTAU KONSTRUKSI',
} as const;

export interface NavItem {
  id: NavKey;
  label: string;
  href?: string;
  active?: boolean;
  badge?: string;
}

export interface ShellScope {
  opdName: string;
  opdId: string;
  tahunAnggaran: number;
  actorRole: string;
}

interface AppShellProps {
  scope?: ShellScope;
  navItems: NavItem[];
  activeNav?: NavKey;
  onSelectNav?: (key: NavKey) => void;
  onChangeFiscalYear?: Dispatch<SetStateAction<number>>;
  pageTitle?: string;
  pageSubtitle?: string;
  roleLabel?: string;
  children: ReactNode;
}

// [Oultra29] AppShell kompatibel dengan main.tsx + Logo Kab. Karimun & judul SI-PANTAU KONSTRUKSI
export function AppShell({
  scope,
  navItems,
  activeNav,
  onSelectNav,
  onChangeFiscalYear,
  pageTitle,
  pageSubtitle,
  roleLabel,
  children,
}: AppShellProps) {
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);

  const resolvedTitle = pageTitle ?? APP_IDENTITY.appName;
  const resolvedSubtitle =
    pageSubtitle ??
    (scope
      ? `${scope.opdName} (${scope.opdId}) · TA ${scope.tahunAnggaran}`
      : `${APP_IDENTITY.regency} · Provinsi ${APP_IDENTITY.province}`);
  const resolvedRole = roleLabel ?? scope?.actorRole ?? 'Auditor / Verifikator';

  return (
    <div className="sp-shell">
      <aside className="sp-sidebar flex flex-col justify-between p-4" aria-label="Navigasi Utama">
        <div className="space-y-6">
          <div className="sp-brand border-b border-white/15 pb-4 mb-4">
            <div className="sp-brand-row">
              <span className="sp-brand-logo" aria-label="Logo Kabupaten Karimun">
                {!logoLoadFailed ? (
                  <img
                    src="/kabkarimun.png"
                    alt="Logo Kabupaten Karimun"
                    className="sp-brand-logo-img"
                    onError={() => setLogoLoadFailed(true)}
                  />
                ) : (
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                    <path
                      d="M12 2.5L4.5 5.8v5.7c0 4.9 3.2 9.1 7.5 10.5 4.3-1.4 7.5-5.6 7.5-10.5V5.8L12 2.5Z"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M8.5 15.5h7M10 15.5v-3.2l2-2.3 2 2.3v3.2"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </span>
              <div className="sp-brand-text">
                <div className="sp-brand-title">SI-PANTAU KONSTRUKSI</div>
                <div className="sp-brand-kicker">Kabupaten Karimun</div>
              </div>
            </div>
          </div>

          <nav className="space-y-2.5 mt-2" aria-label="Menu Modul">
            {navItems.map((item) => {
              const isActive = item.active ?? item.id === activeNav;
              const handleClick = () => {
                onSelectNav?.(item.id);
                if (item.href && typeof window !== 'undefined' && item.href.startsWith('#')) {
                  window.location.hash = item.href;
                }
              };
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={handleClick}
                  className={`sp-nav-item ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className="truncate">{item.label}</span>
                  {item.badge ? <span className="sp-nav-badge">{item.badge}</span> : null}
                </button>
              );
            })}
          </nav>

          {scope && onChangeFiscalYear ? (
            <div className="border-t border-white/15 pt-3 text-xs text-slate-200">
              <label htmlFor="sp-ta-select" className="mb-1 block text-[11px] text-slate-300">
                Tahun Anggaran
              </label>
              <select
                id="sp-ta-select"
                value={scope.tahunAnggaran}
                onChange={(e) => onChangeFiscalYear(Number(e.target.value))}
                className="sp-ta-select w-full rounded px-2.5 py-1.5 text-xs"
              >
                <option value={2026}>2026</option>
                <option value={2025}>2025</option>
                <option value={2024}>2024</option>
              </select>
            </div>
          ) : null}
        </div>

        <div className="border-t border-white/15 pt-3 text-[11px] text-slate-300">
          <div className="font-medium text-white">Mode Audit Terkunci</div>
          <div className="opacity-75">Kepatuhan PP 12/2019 · BSrE</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sp-topbar flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold text-slate-900">{resolvedTitle}</h1>
            <p className="truncate text-xs text-slate-500">{resolvedSubtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="sp-role-pill">{resolvedRole}</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}