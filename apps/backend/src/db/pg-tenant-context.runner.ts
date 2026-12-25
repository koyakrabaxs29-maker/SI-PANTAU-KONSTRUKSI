import type { TenantContext } from "../modules/disbursements/disbursements.repository.js";

export interface PgQueryResult<TRow = Record<string, unknown>> {
  rows: TRow[];
}

export interface PgClientLike {
  query<TRow = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<PgQueryResult<TRow>>;
}

export interface PgPoolLike {
  connect(): Promise<PgClientLike & { release(): void }>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class PgTenantContextRunner {
  constructor(private readonly pool: PgPoolLike) {}

  async runInTenantTransaction<T>(
    ctx: TenantContext,
    work: (client: PgClientLike) => Promise<T>,
  ): Promise<T> {
    if (!UUID_REGEX.test(ctx.opdId)) {
      throw new Error("RLS_INVALID_OPD_ID: opdId harus berupa UUID valid.");
    }
    if (!Number.isInteger(ctx.tahunAnggaran) || ctx.tahunAnggaran < 2000 || ctx.tahunAnggaran > 2100) {
      throw new Error("RLS_INVALID_FISCAL_YEAR: tahunAnggaran di luar rentang valid.");
    }

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `SELECT
          set_config('app.current_opd_id', $1, true),
          set_config('app.current_fiscal_year', $2, true),
          set_config('app.is_auditor', $3, true)`,
        [ctx.opdId, String(ctx.tahunAnggaran), ctx.isAuditor ? "true" : "false"],
      );

      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}