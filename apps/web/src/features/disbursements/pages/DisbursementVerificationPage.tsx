import { useMemo, useState } from "react";
import { resolveSignatoryRole, resolveVerifierRole, type DisbursementStatus, type RoleCode } from "@sipantau/shared";
import { RoleBadge } from "../components/RoleBadge.js";
import { SpmCountdownBanner } from "../components/SpmCountdownBanner.js";

export interface ChecklistState {
  contractOrAddendum: boolean;
  performanceGuarantee: boolean;
  validatedProgressReport: boolean;
  paymentMinutesBa: boolean;
  taxInvoice: boolean;
  contractorBankAccount: boolean;
}

const CHECKLIST_ITEMS: Array<{ key: keyof ChecklistState; label: string }> = [
  { key: "contractOrAddendum", label: "Kontrak / Adendum (CCO) sah" },
  { key: "performanceGuarantee", label: "Jaminan pelaksanaan / uang muka terverifikasi" },
  { key: "validatedProgressReport", label: "Laporan progres fisik tervalidasi PPKOM" },
  { key: "paymentMinutesBa", label: "Berita Acara Pembayaran (BAP) sesuai bobot" },
  { key: "taxInvoice", label: "Faktur pajak & SSP/billing lengkap" },
  { key: "contractorBankAccount", label: "Rekening penyedia sesuai kontrak" },
];

export function DisbursementVerificationPage(props: {
  disbursementId: string;
  hasKpa: boolean;
  actorRole: RoleCode;
  status: DisbursementStatus;
  verifiedAtIso?: string;
  deadlineIso?: string;
  onSubmitVerification: (payload: { checklist: ChecklistState; complete: boolean; notes: string }) => void;
  onSignSpm: () => void;
}) {
  const [checklist, setChecklist] = useState<ChecklistState>({
    contractOrAddendum: false,
    performanceGuarantee: false,
    validatedProgressReport: false,
    paymentMinutesBa: false,
    taxInvoice: false,
    contractorBankAccount: false,
  });
  const [notes, setNotes] = useState("");
  const [sptjmAccepted, setSptjmAccepted] = useState(false);

  const verifierRole = resolveVerifierRole(props.hasKpa);
  const signatoryRole = resolveSignatoryRole(props.hasKpa);
  const isComplete = useMemo(() => Object.values(checklist).every(Boolean), [checklist]);
  const canVerify = props.actorRole === verifierRole;
  const canSignSpm =
    props.actorRole === signatoryRole && props.status === "VERIFIED_READY_SPM" && sptjmAccepted;

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-6">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <h1 className="text-lg font-semibold">Verifikasi Pencairan SPP-LS · {props.disbursementId}</h1>
          <p className="text-xs text-slate-600">
            Verifikator wajib: <strong>{verifierRole}</strong> · Penandatangan SPM-LS: <strong>{signatoryRole}</strong>
          </p>
        </div>
        <RoleBadge role={props.actorRole} />
      </header>

      <SpmCountdownBanner verifiedAtIso={props.verifiedAtIso} deadlineIso={props.deadlineIso} />

      <section className="rounded-lg border p-4 space-y-2" aria-label="Checklist Kelengkapan PP 12/2019">
        <h2 className="text-sm font-semibold">Checklist Kelengkapan Berkas</h2>
        {CHECKLIST_ITEMS.map((item) => (
          <label key={item.key} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={checklist[item.key]}
              disabled={!canVerify}
              onChange={(e) => setChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }))}
            />
            <span>{item.label}</span>
          </label>
        ))}
        <textarea
          className="mt-2 w-full rounded border p-2 text-sm"
          rows={2}
          placeholder="Catatan pengembalian per item checklist (wajib jika dikembalikan)..."
          value={notes}
          disabled={!canVerify}
          onChange={(e) => setNotes(e.target.value)}
        />
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            disabled={!canVerify}
            onClick={() => props.onSubmitVerification({ checklist, complete: isComplete, notes })}
            className="rounded bg-amber-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            {isComplete ? "Sahkan Verifikasi & Terbitkan Surat" : "Kembalikan Berkas ke Bendahara"}
          </button>
        </div>
      </section>

      <section className="rounded-lg border p-4 space-y-3" aria-label="Gerbang Tanda Tangan SPM-LS">
        <h2 className="text-sm font-semibold">Otorisasi SPM-LS ({signatoryRole})</h2>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={sptjmAccepted}
            disabled={props.status !== "VERIFIED_READY_SPM"}
            onChange={(e) => setSptjmAccepted(e.target.checked)}
          />
          <span>Saya menyetujui SPTJM dan memastikan verifikasi PPK sudah sah.</span>
        </label>
        <button
          type="button"
          disabled={!canSignSpm}
          onClick={props.onSignSpm}
          className="rounded bg-emerald-700 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {props.status === "VERIFIED_READY_SPM"
            ? `Tanda Tangan SPM-LS (${signatoryRole})`
            : "Terkunci — Menunggu Verifikasi PPK"}
        </button>
      </section>
    </main>
  );
}