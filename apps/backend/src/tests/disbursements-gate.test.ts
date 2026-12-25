import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BsreSigningWorker,
  type BsreQueueJobRecord,
  type BsreQueueWorkerRepository,
} from "../integrations/bsre-queue.worker.js";
import type { BsreClient } from "../integrations/bsre.client.js";
import type { TenantContext } from "../modules/disbursements/disbursements.repository.js";

const SPP_LS_REQUIRED_CHECKLIST = [
  "KONTRAK_TERVALIDASI",
  "BA_PROGRESS_TERVERIFIKASI",
  "BUKTI_FOTO_GEOTAG",
  "SPTJM_TERLAMPIR",
  "PAJAK_SSP_LUNAS",
  "REKENING_PENYEDIA_VALID",
] as const;

type PairRole = "PPK_SKPD" | "PA" | "PPK_UNIT" | "KPA";

function verifySppLsChecklist(completedItems: readonly string[]): { ok: boolean; missing: string[] } {
  const set = new Set(completedItems);
  const missing = SPP_LS_REQUIRED_CHECKLIST.filter((item) => !set.has(item));
  return { ok: missing.length === 0, missing };
}

function evaluateSpmCountdown48h(submittedAtIso: string, nowIso: string): {
  withinWindow: boolean;
  remainingMs: number;
} {
  const windowMs = 48 * 60 * 60 * 1000;
  const elapsed = Date.parse(nowIso) - Date.parse(submittedAtIso);
  const remainingMs = windowMs - elapsed;
  return { withinWindow: remainingMs >= 0, remainingMs };
}

function isValidPairedAuthorization(
  firstRole: PairRole,
  secondRole: PairRole,
  firstUserId: string,
  secondUserId: string,
): boolean {
  if (firstUserId === secondUserId) return false;
  const pair = new Set<PairRole>([firstRole, secondRole]);
  const validSkpd = pair.has("PPK_SKPD") && pair.has("PA");
  const validUnit = pair.has("PPK_UNIT") && pair.has("KPA");
  return validSkpd || validUnit;
}

describe("[Oultra29] SI-PANTAU KONSTRUKSI - Gerbang Pencairan & BsreSigningWorker", () => {
  it("memvalidasi 6 checklist wajib SPP-LS", () => {
    const incomplete = verifySppLsChecklist(SPP_LS_REQUIRED_CHECKLIST.slice(0, 5));
    assert.equal(incomplete.ok, false);
    assert.deepEqual(incomplete.missing, ["REKENING_PENYEDIA_VALID"]);

    const complete = verifySppLsChecklist(SPP_LS_REQUIRED_CHECKLIST);
    assert.equal(complete.ok, true);
    assert.equal(complete.missing.length, 0);
  });

  it("menegakkan countdown 48 jam SPM-LS", () => {
    const submitted = "2026-12-20T00:00:00.000Z";
    const inside = evaluateSpmCountdown48h(submitted, "2026-12-21T23:59:59.000Z");
    assert.equal(inside.withinWindow, true);
    assert.ok(inside.remainingMs > 0);

    const expired = evaluateSpmCountdown48h(submitted, "2026-12-22T00:00:01.000Z");
    assert.equal(expired.withinWindow, false);
    assert.ok(expired.remainingMs < 0);
  });

  it("memvalidasi otorisasi berpasangan PPK_SKPD<->PA dan PPK_UNIT<->KPA (anti-rangkap)", () => {
    assert.equal(isValidPairedAuthorization("PPK_SKPD", "PA", "u-1", "u-2"), true);
    assert.equal(isValidPairedAuthorization("KPA", "PPK_UNIT", "u-3", "u-4"), true);

    // Rangkap jabatan / user sama harus ditolak
    assert.equal(isValidPairedAuthorization("PPK_SKPD", "PA", "u-1", "u-1"), false);
    // Pasangan lintas level harus ditolak
    assert.equal(isValidPairedAuthorization("PPK_SKPD", "KPA", "u-1", "u-2"), false);
  });

  it("memproses BsreSigningWorker: SIGNED, backoff retry, dan DEAD_LETTER", async () => {
    const ctx: TenantContext = { opdId: "opd-pupr-karimun", tahunAnggaran: 2026 };
    const jobs: BsreQueueJobRecord[] = [
      {
        id: "job-ok",
        opdId: "opd-pupr-karimun",
        tahunAnggaran: 2026,
        disbursementId: "spm-001",
        jobType: "SPM_BSRE_SIGN",
        documentSha256: "a".repeat(64),
        signerNik: "2101010101010001",
        signerRole: "PA",
        attempts: 0,
        maxAttempts: 3,
      },
      {
        id: "job-retry",
        opdId: "opd-pupr-karimun",
        tahunAnggaran: 2026,
        disbursementId: "spm-002",
        jobType: "VERIFICATION_PDF",
        documentSha256: "b".repeat(64),
        signerNik: "2101010101010002",
        signerRole: "PPK_SKPD",
        attempts: 0,
        maxAttempts: 3,
      },
      {
        id: "job-dlq",
        opdId: "opd-pupr-karimun",
        tahunAnggaran: 2026,
        disbursementId: "spm-003",
        jobType: "SPM_BSRE_SIGN",
        documentSha256: "c".repeat(64),
        signerNik: "2101010101010003",
        signerRole: "PA",
        attempts: 2,
        maxAttempts: 3,
      },
    ];

    const signedIds: string[] = [];
    const retryCalls: Array<{ jobId: string; deadLetter: boolean; nextRetryAtIso: string }> = [];

    const repo: BsreQueueWorkerRepository = {
      async claimPendingJobs() {
        return jobs;
      },
      async markSigned(_c, jobId) {
        signedIds.push(jobId);
      },
      async markRetryOrDeadLetter(_c, jobId, _msg, nextRetryAtIso, deadLetter) {
        retryCalls.push({ jobId, deadLetter, nextRetryAtIso });
      },
    };

    const fakeBsreClient = {
      async signDocumentHash(input: { disbursementId: string }) {
        if (input.disbursementId === "spm-001") {
          return { referenceId: "BSRE-REF-001", signedSha256: "d".repeat(64) };
        }
        throw new Error("BSrE timeout");
      },
    } as unknown as BsreClient;

    const worker = new BsreSigningWorker(repo, fakeBsreClient, { baseBackoffMs: 500 });
    const summary = await worker.processBatch(ctx);

    assert.deepEqual(summary, {
      claimed: 3,
      signed: 1,
      retried: 1,
      deadLettered: 1,
    });
    assert.deepEqual(signedIds, ["job-ok"]);
    assert.equal(retryCalls[0]?.jobId, "job-retry");
    assert.equal(retryCalls[0]?.deadLetter, false);
    assert.equal(retryCalls[1]?.jobId, "job-dlq");
    assert.equal(retryCalls[1]?.deadLetter, true);
  });
});