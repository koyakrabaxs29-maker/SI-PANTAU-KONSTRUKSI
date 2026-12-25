export function SpmCountdownBanner({
  verifiedAtIso,
  deadlineIso,
  nowMs = Date.now(),
}: {
  verifiedAtIso?: string;
  deadlineIso?: string;
  nowMs?: number;
}) {
  if (!verifiedAtIso || !deadlineIso) {
    return (
      <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
        Countdown 48 jam SPM-LS aktif setelah verifikasi PPK_SKPD / PPK_UNIT dinyatakan lengkap.
      </div>
    );
  }

  const remainingMs = Math.max(0, new Date(deadlineIso).getTime() - nowMs);
  const hours = Math.floor(remainingMs / (1000 * 60 * 60));
  const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
  const expired = remainingMs === 0;

  return (
    <div
      className={`rounded-md border p-3 text-xs ${
        expired ? "border-red-300 bg-red-50 text-red-900" : "border-emerald-300 bg-emerald-50 text-emerald-900"
      }`}
    >
      <div className="font-semibold">
        {expired ? "Batas waktu 2 hari SPM-LS terlewati" : `Sisa waktu penerbitan SPM-LS: ${hours}j ${minutes}m`}
      </div>
      <div className="mt-0.5 opacity-80">Terverifikasi: {verifiedAtIso} · Batas: {deadlineIso}</div>
    </div>
  );
}