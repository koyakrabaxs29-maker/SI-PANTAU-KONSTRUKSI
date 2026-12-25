import { ConstructionPackagesPage, type ConstructionPackageRow } from "./ConstructionPackagesPage.js";
import { useBsreQueue } from "../../signing/hooks/useBsreQueue.js";
import type { TenantRequestScope } from "../../signing/api/bsreQueue.api.js";

export interface BsreJobBinding {
  jobId: string;
  disbursementId: string;
  documentSha256: string;
}

export function ConstructionPackagesLivePage({
  apiBaseUrl,
  scope,
  packages,
  jobBindings,
  onSelectPackage,
}: {
  apiBaseUrl: string;
  scope: TenantRequestScope;
  packages: ConstructionPackageRow[];
  jobBindings: Record<string, BsreJobBinding>;
  onSelectPackage?: (paketId: string) => void;
}) {
  const { items, loading, retryingJobId, error, retryJob } = useBsreQueue({
    baseUrl: apiBaseUrl,
    scope,
  });

  const handleRetryBsreJob = (jobId: string) => {
    const binding = jobBindings[jobId];
    if (!binding) return;

    const passphraseToken = window.prompt("Masukkan token/passphrase TTE BSrE untuk retry SPM-LS:");
    if (!passphraseToken) return;

    void retryJob({
      jobId: binding.jobId,
      disbursementId: binding.disbursementId,
      documentSha256: binding.documentSha256,
      passphraseToken,
    });
  };

  return (
    <div className="space-y-3">
      {error ? (
        <div
          role="alert"
          className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      ) : null}

      {loading && items.length === 0 ? (
        <div className="rounded border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          Memuat antrean TTE BSrE...
        </div>
      ) : null}

      <ConstructionPackagesPage
        packages={packages}
        bsreQueue={items}
        onSelectPackage={onSelectPackage}
        onRetryBsreJob={retryingJobId ? undefined : handleRetryBsreJob}
      />
    </div>
  );
}