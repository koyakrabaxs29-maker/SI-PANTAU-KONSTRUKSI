// [Oultra29] Wrapper transaksi PostgreSQL (pg) dengan konteks RLS OPD per transaksi
import { BadRequestException, Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';
import { requireCurrentOpdContext } from './context/opd-context.storage';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface RlsContext {
  opdId: string;
  userId?: string;
  roleCode?: string;
  tahunAnggaran?: number;
}

@Injectable()
export class RlsPgService implements OnModuleDestroy {
  private readonly pool: Pool;

  constructor() {
    const connectionString = process.env.DATABASE_URL_APP;
    if (!connectionString) {
      throw new Error('[Oultra29] DATABASE_URL_APP (sipantau_app) belum diatur.');
    }
    this.pool = new Pool({
      connectionString,
      max: Number(process.env.PG_POOL_MAX ?? 20),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  private assertValidUuid(value: string, label: string): string {
    const trimmed = value.trim();
    if (!UUID_RE.test(trimmed)) {
      throw new BadRequestException(`[Oultra29] ${label} tidak valid.`);
    }
    return trimmed.toLowerCase();
  }

  async runInCurrentOpdTransaction<T>(
    fn: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    let ctx: RlsContext;
    try {
      ctx = requireCurrentOpdContext();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Konteks OPD tidak tersedia.';
      throw new BadRequestException(message);
    }
    return this.runInOpdTransaction(ctx, fn);
  }

  async runInOpdTransaction<T>(
    ctx: RlsContext,
    fn: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const opdId = this.assertValidUuid(ctx.opdId, 'opd_id');
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SELECT set_config('app.current_opd_id', $1, true)`, [opdId]);
      await client.query(`SELECT set_config('app.opd_id', $1, true)`, [opdId]);
      if (ctx.userId) {
        const userId = this.assertValidUuid(ctx.userId, 'user_id');
        await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userId]);
      }
      if (ctx.roleCode) {
        await client.query(`SELECT set_config('app.current_role_code', $1, true)`, [ctx.roleCode.trim()]);
      }
      if (ctx.tahunAnggaran) {
        await client.query(`SELECT set_config('app.tahun_anggaran', $1, true)`, [String(ctx.tahunAnggaran)]);
      }
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch {}
      throw err;
    } finally {
      client.release();
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}