import type { PgTenantContextRunner } from "../../db/pg-tenant-context.runner.js";
import type { TenantContext } from "../disbursements/disbursements.repository.js";
import type { BeritaAcaraRepository } from "./ba.service.js";
import type { BeritaAcaraDraft, BeritaAcaraKind } from "./ba.schema.js";

interface BeritaAcaraRow {
  id: string;
  paket_id: string;
  kind: BeritaAcaraKind;
  termin_number: number;
  claimed_weight_pct: string | number;
  verified_weight_pct: string | number;
  document_sha256: string;
  status: "DRAFT" | "VALIDATED" | "SIGNED_BSRE";
}

function mapBaRow(row: BeritaAcaraRow): BeritaAcaraDraft {
  return {
    baId: row.id,
    paketId: row.paket_id,
    kind: row.kind,
    terminNumber: Number(row.termin_number),
    claimedWeightPct: Number(row.claimed_weight_pct),
    verifiedWeightPct: Number(row.verified_weight_pct),
    documentSha256: row.document_sha256,
    status: row.status,
  };
}

export class PgBeritaAcaraRepository implements BeritaAcaraRepository {
  constructor(private readonly runner: PgTenantContextRunner) {}

  async saveDraft(ctx: TenantContext, draft: BeritaAcaraDraft): Promise<BeritaAcaraDraft> {
    return this.runner.runInTenantTransaction(ctx, async (client) => {
      const res = await client.query<BeritaAcaraRow>(
        `INSERT INTO berita_acara (
          id, opd_id, tahun_anggaran, paket_id, kind, termin_number,
          claimed_weight_pct, verified_weight_pct, document_sha256, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'DRAFT')
        ON CONFLICT (id) DO UPDATE
          SET claimed_weight_pct = EXCLUDED.claimed_weight_pct,
              verified_weight_pct = EXCLUDED.verified_weight_pct,
              document_sha256 = EXCLUDED.document_sha256,
              updated_at = NOW()
        RETURNING id, paket_id, kind, termin_number, claimed_weight_pct,
                  verified_weight_pct, document_sha256, status`,
        [
          draft.baId,
          ctx.opdId,
          ctx.tahunAnggaran,
          draft.paketId,
          draft.kind,
          draft.terminNumber,
          draft.claimedWeightPct,
          draft.verifiedWeightPct,
          draft.documentSha256,
        ],
      );
      return mapBaRow(res.rows[0]);
    });
  }

  async markValidated(
    ctx: TenantContext,
    baId: string,
    validatorRole: "PPKOM" | "PPK_SKPD" | "PPK_UNIT",
  ): Promise<BeritaAcaraDraft> {
    return this.runner.runInTenantTransaction(ctx, async (client) => {
      const res = await client.query<BeritaAcaraRow>(
        `UPDATE berita_acara
         SET status = 'VALIDATED',
             validated_by_role = $2,
             validated_at = NOW(),
             updated_at = NOW()
         WHERE id = $1
         RETURNING id, paket_id, kind, termin_number, claimed_weight_pct,
                   verified_weight_pct, document_sha256, status`,
        [baId, validatorRole],
      );
      if (!res.rows[0]) throw new Error("BERITA_ACARA_NOT_FOUND");
      return mapBaRow(res.rows[0]);
    });
  }
}