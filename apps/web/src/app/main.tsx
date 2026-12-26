import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles/sipantau-theme.css";
import { AppShell, type NavItem } from "../components/AppShell.js";
import { ConstructionProgressPage } from "../features/progress/pages/ConstructionProgressPage.js";
import { DisbursementVerificationPage } from "../features/disbursements/pages/DisbursementVerificationPage.js";
import { PpkContractsPanel } from "../features/contracts/PpkContractsPanel.js";

function PreviewApp() {
  const activeOpdId = "dpupr-karimun";
  const [tab, setTab] = useState<"contracts" | "progress" | "verify">("contracts");
  const [year, setYear] = useState<number>(2026);

  const navItems: NavItem[] = [
        { id: "contracts", label: "Kontrak PPK", href: "#contracts", active: tab === "contracts" },
{ id: "progress", label: "Progres & Deviasi", href: "#progress", active: tab === "progress" },
    { id: "verify", label: "Verifikasi SPP-LS", href: "#verify", active: tab === "verify" },
  ];

  return (
    <AppShell
      scope={{
        opdName: "DPUPR Kabupaten Karimun",
        opdId: activeOpdId,
        tahunAnggaran: year,
        actorRole: "PPK_SKPD",
      }}
      navItems={navItems}
      onChangeFiscalYear={setYear}
      onSelectNav={(key) => { if (key === "contracts" || key === "progress" || key === "verify") setTab(key); }}
    >
      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => setTab("contracts")}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900"
        >
          Kontrak PPK
        </button>
        <button
          type="button"
          onClick={() => setTab("progress")}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900"
        >
          Progres & Audit
        </button>
        <button
          type="button"
          onClick={() => setTab("verify")}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900"
        >
          Verifikasi SPP-LS
        </button>
      </div>

      {tab === "contracts" ? (
        <PpkContractsPanel opdId={activeOpdId} tahunAnggaran={year} />
      ) : tab === "progress" ? (
        <ConstructionProgressPage
          paketCode="KRM-2026-04"
          paketName="Peningkatan Jalan Lingkar Kundur"
          plannedPct={68}
          actualPct={54}
          contractValueFormatted="Rp 4.850.000.000"
          planFrame={{
            url: "https://placehold.co/800x400/0F2942/FFFFFF?text=Rencana+Teknis",
            label: "Gambar Rencana / Shop Drawing",
            capturedAtIso: "2026-10-01",
          }}
          fieldFrame={{
            url: "https://placehold.co/800x400/1E293B/E2E8F0?text=Foto+Lapangan+Geotag",
            label: "Bukti Lapangan Terkunci",
            coords: "0.8124, 103.4312",
            sha256Prefix: "9f86d081",
          }}
          auditRows={[
            {
              id: "aud-1",
              createdAt: "2026-12-20 09:15",
              actorUserId: "usr-ppkom",
              roleCode: "PPKOM",
              action: "VALIDATE_BA_PROGRESS",
              entityId: "BA-01",
              summary: "Bobot fisik 54% tervalidasi",
            },
          ]}
        />
      ) : (
        <DisbursementVerificationPage
          disbursementId="SPP-LS-002"
          hasKpa={false}
          actorRole="PPK_SKPD"
          status="SPP_DRAFT"
          onSubmitVerification={() => undefined}
          onSignSpm={() => undefined}
        />
      )}
    </AppShell>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PreviewApp />
  </StrictMode>,
);
