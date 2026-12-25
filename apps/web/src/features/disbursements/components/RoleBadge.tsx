import { FINANCE_ROLES, type RoleCode } from "@sipantau/shared";

export function RoleBadge({ role }: { role: RoleCode }) {
  const tone =
    role === "AUDITOR_READONLY"
      ? "bg-slate-100 text-slate-800"
      : FINANCE_ROLES.has(role)
      ? "bg-amber-100 text-amber-900"
      : "bg-sky-100 text-sky-900";
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${tone}`}>{role}</span>;
}