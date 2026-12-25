// [Oultra29] Penyimpanan konteks RLS OPD per request menggunakan AsyncLocalStorage
import { AsyncLocalStorage } from 'node:async_hooks';
import type { RlsContext } from '../rls-pg.service';

export const opdContextStorage = new AsyncLocalStorage<RlsContext>();

export function getCurrentOpdContext(): RlsContext | undefined {
  return opdContextStorage.getStore();
}

export function requireCurrentOpdContext(): RlsContext {
  const ctx = opdContextStorage.getStore();
  if (!ctx?.opdId) {
    throw new Error('[Oultra29] Konteks opdId tidak tersedia pada AsyncLocalStorage.');
  }
  return ctx;
}