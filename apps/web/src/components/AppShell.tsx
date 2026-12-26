// [Oultra29] Shell navigasi utama SI-PANTAU KONSTRUKSI (mendukung scope OPD & tahun anggaran)
import type { Dispatch, ReactNode, SetStateAction } from 'react';

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  active?: boolean;
}

export interface WorkspaceScope {
  opdName: string;
  opdId: string;
  tahunAnggaran: number;
  actorRole: string;
}

export interface AppShellProps {
  title?: string;
  subtitle?: string;
  scope?: WorkspaceScope;
  navItems?: NavItem[];
  activeNavId?: string;
  onSelectNav?: (id: string) => void;
  onChangeFiscalYear?: Dispatch<SetStateAction<number>>;
  children: ReactNode;
}

export function AppShell({
  title = 'SI-PANTAU KONSTRUKSI',
  subtitle,
  scope,
  navItems = [],
  activeNavId,
  onSelectNav,
  onChangeFiscalYear,
  children,
}: AppShellProps) {
  return (
    <div className="sipantau-shell">
      <header className="sipantau-topbar">
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
          {scope && (
            <small>
              {scope.opdName} ({scope.opdId}) • TA {scope.tahunAnggaran} • Peran: {scope.actorRole}
            </small>
          )}
        </div>
        {onChangeFiscalYear && scope && (
          <label>
            TA:{' '}
            <select
              value={scope.tahunAnggaran}
              onChange={(e) => onChangeFiscalYear(Number(e.target.value))}
            >
              <option value={2025}>2025</option>
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
            </select>
          </label>
        )}
      </header>
      {navItems.length > 0 && (
        <nav aria-label="Navigasi utama">
          {navItems.map((item) => {
            const isActive = item.active ?? item.id === activeNavId;
            return (
              <a
                key={item.id}
                href={item.href ?? `#${item.id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  if (onSelectNav) {
                    e.preventDefault();
                    onSelectNav(item.id);
                  }
                }}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
      <main>{children}</main>
    </div>
  );
}