// [Oultra29] Panel daftar kegiatan, pekerjaan, dan detail kontrak modul PPK
import { useEffect, useMemo, useState } from 'react';
import { APP_IDENTITY } from '@sipantau/shared';
import { FALLBACK_CONTRACTS, type PpkContractRow } from './fixtures.js';

interface PpkContractsPanelProps {
  opdId?: string;
  tahunAnggaran?: number;
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function PpkContractsPanel({ opdId, tahunAnggaran }: PpkContractsPanelProps) {
  const [items, setItems] = useState<PpkContractRow[]>(FALLBACK_CONTRACTS);
  const [selectedId, setSelectedId] = useState<string>(FALLBACK_CONTRACTS[0]?.id ?? '');
  const [query, setQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [usingFallback, setUsingFallback] = useState<boolean>(true);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (opdId) params.set('opdId', opdId);
    if (tahunAnggaran) params.set('tahunAnggaran', String(tahunAnggaran));
    const qs = params.toString();
    const url = `${APP_IDENTITY.apiPrefix}/ppk/contracts${qs ? `?${qs}` : ''}`;

    void (async () => {
      setLoading(true);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          if (!controller.signal.aborted) {
            setUsingFallback(true);
            setLoading(false);
          }
          return;
        }
        const json = (await res.json()) as { data?: PpkContractRow[]; items?: PpkContractRow[] };
        const rows = Array.isArray(json.data) ? json.data : json.items;
        if (!controller.signal.aborted && Array.isArray(rows)) {
          setItems(rows);
          setUsingFallback(false);
          setSelectedId((prev) => (rows.some((r) => r.id === prev) ? prev : rows[0]?.id ?? ''));
          setLoading(false);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setUsingFallback(true);
          setLoading(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [opdId, tahunAnggaran]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((row) => {
      if (opdId && row.opdId && row.opdId !== opdId) return false;
      if (tahunAnggaran && row.tahunAnggaran && row.tahunAnggaran !== tahunAnggaran) return false;
      if (!q) return true;
      return (
        row.activityName.toLowerCase().includes(q) ||
        row.workPackageName.toLowerCase().includes(q) ||
        row.contractNumber.toLowerCase().includes(q) ||
        row.contractorName.toLowerCase().includes(q) ||
        row.supervisorConsultantName.toLowerCase().includes(q)
      );
    });
  }, [items, opdId, tahunAnggaran, query]);

  const selected = filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null;
  const totalValue = filtered.reduce((sum, r) => sum + r.contractValueIdr, 0);

  return (
    <section className="ppk-contracts-panel">
      <header className="ppk-contracts-header">
        <div>
          <h2>Daftar Kegiatan &amp; Pekerjaan Kontrak (PPK)</h2>
          <p>
            {filtered.length} paket • Total Nilai Kontrak: <strong>{formatIdr(totalValue)}</strong>
            {loading ? ' • Memuat data...' : usingFallback ? ' • Mode Fixture Lokal' : ' • Data API'}
          </p>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nomor kontrak, paket, penyedia, konsultan..."
          aria-label="Cari kontrak PPK"
        />
      </header>

      <div className="ppk-contracts-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Kegiatan / Pekerjaan</th>
              <th>Nomor Kontrak</th>
              <th>Tanggal Kontrak</th>
              <th>Nilai Kontrak</th>
              <th>Waktu Pelaksanaan</th>
              <th>Penyedia Jasa</th>
              <th>Konsultan Pengawas</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8}>Memuat daftar kontrak PPK...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  Tidak ada kontrak PPK untuk {opdId ?? 'semua OPD'} TA {tahunAnggaran ?? 'semua tahun'}.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => setSelectedId(row.id)}
                  className={selected?.id === row.id ? 'is-selected' : undefined}
                >
                  <td>
                    <strong>{row.workPackageName}</strong>
                    <div>{row.activityName}</div>
                  </td>
                  <td>{row.contractNumber}</td>
                  <td>{row.contractDateIso}</td>
                  <td>{formatIdr(row.contractValueIdr)}</td>
                  <td>
                    {row.executionPeriodDays} hari ({row.startDateIso} s.d. {row.endDateIso})
                  </td>
                  <td>{row.contractorName}</td>
                  <td>{row.supervisorConsultantName}</td>
                  <td>{row.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <aside className="ppk-contract-detail">
          <h3>Detail Kontrak Terpilih — {selected.contractNumber}</h3>
          <dl>
            <div>
              <dt>Kegiatan</dt>
              <dd>{selected.activityName}</dd>
            </div>
            <div>
              <dt>Pekerjaan</dt>
              <dd>{selected.workPackageName}</dd>
            </div>
            <div>
              <dt>Penyedia Jasa</dt>
              <dd>{selected.contractorName}</dd>
            </div>
            <div>
              <dt>Konsultan Pengawas</dt>
              <dd>{selected.supervisorConsultantName}</dd>
            </div>
            <div>
              <dt>Progres Fisik / Keuangan</dt>
              <dd>
                {selected.physicalProgressPct}% / {selected.financialProgressPct}%
              </dd>
            </div>
          </dl>
        </aside>
      )}
    </section>
  );
}