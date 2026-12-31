import { useCallback, useEffect, useMemo, useState } from 'react';
import { listAuditLogs } from '../../services/moduleServices';
import { ROLE_LABELS } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';
import { Card, Spinner, StatusDot } from '../atoms';
import { PageHeader, SearchBar } from '../molecules';

const ACTION_META = {
  'asset.created': { label: 'Aset dibuat', tone: 'teal' },
  'asset.updated': { label: 'Aset diperbarui', tone: 'blue' },
  'asset.deleted': { label: 'Aset dihapus', tone: 'amber' },
  'access.denied': { label: 'Akses ditolak', tone: 'red' },
  'vulnerability.verified': { label: 'Temuan diverifikasi', tone: 'teal' },
};

export function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listAuditLogs({ action: actionFilter || undefined });
      setLogs(res.data || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat catatan audit.');
    } finally {
      setLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (row) =>
        row.actor_name?.toLowerCase().includes(q) ||
        row.entity_id?.toLowerCase().includes(q) ||
        row.detail?.summary?.toLowerCase().includes(q) ||
        row.action?.toLowerCase().includes(q)
    );
  }, [logs, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Log"
        description="Jejak aktivitas perubahan data serta catatan penolakan akses lintas unit oleh backend."
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            id="audit-search"
            value={search}
            onChange={setSearch}
            placeholder="Cari aktor, entitas, atau ringkasan"
            className="w-full sm:w-80"
          />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            aria-label="Filter jenis aksi"
            className="h-10 rounded-lg border border-line bg-surface-card px-3 text-[13px] font-medium text-ink transition-colors hover:border-line-strong focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="">Semua aktivitas</option>
            <option value="asset.created">Aset dibuat</option>
            <option value="asset.updated">Aset diperbarui</option>
            <option value="access.denied">Akses ditolak</option>
            <option value="vulnerability.verified">Temuan diverifikasi</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-ink-secondary">
            <Spinner />
            <span>Memuat jejak audit...</span>
          </div>
        ) : error ? (
          <p className="px-6 py-12 text-center text-sm font-medium text-risk-critical-ink">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm font-medium text-ink-muted">
            Tidak ada catatan audit untuk filter saat ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead>
                <tr className="border-b border-line-subtle bg-surface-elevated text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-5 py-3">Aktor</th>
                  <th className="px-4 py-3">Aktivitas</th>
                  <th className="px-4 py-3">Entitas</th>
                  <th className="px-4 py-3">Ringkasan</th>
                  <th className="px-5 py-3 text-right">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {filtered.map((item) => {
                  const meta = ACTION_META[item.action] || { label: item.action, tone: 'neutral' };
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-surface-elevated">
                      <td className="px-5 py-3.5">
                        <p className="text-[13.5px] font-semibold text-ink">{item.actor_name}</p>
                        <p className="text-[12px] text-ink-muted">
                          {ROLE_LABELS[item.actor_role] || item.actor_role}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusDot tone={meta.tone} label={meta.label} />
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-[13px] font-medium text-ink-secondary">
                        {item.entity_id}
                      </td>
                      <td className="px-4 py-3.5 text-[13px] text-ink-secondary">
                        {item.detail?.summary || '—'}
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-right text-[12px] text-ink-muted">
                        {formatDateTime(item.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}