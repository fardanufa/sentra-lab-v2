import { useCallback, useEffect, useMemo, useState } from 'react';
import { listLogs, listUptime } from '../../services/moduleServices';
import { formatDateTime } from '../../utils/format';
import { Button, Card, CardContent, DataOriginBadge, Icon, Spinner, StatusDot } from '../atoms';
import { PageHeader, SearchBar } from '../molecules';

function getHttpTone(status) {
  if (status >= 500) return 'red';
  if (status >= 400) return 'amber';
  return 'teal';
}

export function LogsPage() {
  const [logs, setLogs] = useState([]);
  const [uptime, setUptime] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [selected, setSelected] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [logRes, uptimeRes] = await Promise.all([
        listLogs({ limit: 100 }),
        listUptime({ limit: 100 }),
      ]);
      setLogs(logRes.data || []);
      setUptime(uptimeRes.latest || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat log dan uptime.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((item) => {
      if (sourceFilter && item.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        item.hostname.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q) ||
        item.event_id.toLowerCase().includes(q) ||
        (item.test_id || '').toLowerCase().includes(q)
      );
    });
  }, [logs, search, sourceFilter]);

  const stats = useMemo(() => {
    const total = logs.length;
    const okCount = logs.filter((l) => l.status < 400).length;
    const errCount = total - okCount;
    const avgMs = total
      ? Math.round((logs.reduce((acc, l) => acc + l.request_time * 1000, 0) / total) * 10) / 10
      : 0;
    return [
      { label: 'Total event tercatat', value: total, icon: 'Activity' },
      { label: 'Respons normal (2xx)', value: okCount, icon: 'CheckCircle2' },
      { label: 'Respons galat (4xx/5xx)', value: errCount, icon: 'AlertCircle' },
      { label: 'Rata-rata waktu respons', value: `${avgMs} ms`, icon: 'Clock' },
    ];
  }, [logs]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Log & Uptime"
        description="Event terstruktur Nginx dari collector laboratorium dan hasil pemantauan respons layanan."
        actions={
          <Button variant="secondary" size="sm" onClick={loadData} disabled={loading}>
            <Icon name="RefreshCw" size={14} className={loading ? 'animate-spin' : ''} />
            Muat ulang
          </Button>
        }
      />

      {loading && logs.length === 0 && (
        <div className="surface-card flex items-center justify-center gap-3 py-12 text-sm font-medium text-ink-secondary">
          <Spinner />
          Memuat event log dan uptime...
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-risk-critical-border bg-risk-critical-bg p-5 text-sm font-medium text-risk-critical-ink sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2.5">
            <Icon name="AlertCircle" size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={loadData}>
            Coba lagi
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <Card key={item.label}>
            <CardContent className="flex items-center gap-3.5 pt-5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-elevated text-brand-600 dark:text-brand-400">
                <Icon name={item.icon} size={18} strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-medium leading-snug text-ink-muted">{item.label}</p>
                <p className="tabular-nums mt-0.5 whitespace-nowrap text-[22px] font-bold leading-tight text-ink">
                  {item.value}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-[14px] font-bold text-ink">Status uptime terbaru</h2>
          <DataOriginBadge origin="OBSERVED_LAB" showCode />
        </div>
        {uptime.length === 0 ? (
          <p className="px-5 py-5 text-[13px] font-medium text-ink-muted">
            Belum ada hasil health check scheduler.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {uptime.map((row) => (
              <div
                key={row.asset_id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-elevated px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink">{row.hostname}</p>
                  <p className="mt-0.5 text-[11.5px] text-ink-muted">
                    {row.agent_name || 'Belum ada agen'}
                    {row.response_ms != null ? ` · ${row.response_ms} ms` : ''}
                  </p>
                </div>
                <StatusDot
                  tone={row.status === 'online' ? 'teal' : 'red'}
                  label={row.status === 'online' ? 'Online' : 'Offline'}
                />
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className={`${selected ? 'xl:col-span-8' : 'xl:col-span-12'} overflow-hidden`}>
          <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <SearchBar
              id="logs-search"
              value={search}
              onChange={setSearch}
              placeholder="Cari hostname, path, atau test ID"
              className="w-full sm:w-72"
            />
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              aria-label="Filter sumber log"
              className="h-10 rounded-lg border border-line bg-surface-card px-3 text-[13px] font-medium text-ink transition-colors hover:border-line-strong focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="">Semua sumber</option>
              <option value="nginx-access">nginx-access</option>
              <option value="nginx-error">nginx-error</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead>
                <tr className="border-b border-line-subtle bg-surface-elevated text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-5 py-3">Layanan</th>
                  <th className="px-4 py-3">Permintaan</th>
                  <th className="px-4 py-3">Node</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Latensi</th>
                  <th className="px-5 py-3 text-right">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    aria-selected={selected?.id === item.id}
                    onClick={() => setSelected(item)}
                    className={`cursor-pointer transition-colors hover:bg-surface-elevated ${
                      selected?.id === item.id ? 'bg-surface-elevated/80' : ''
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(item);
                        }}
                        aria-label={`Lihat detail event ${item.hostname} ${item.path}`}
                        className="block rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
                      >
                        <p className="text-[13.5px] font-semibold text-ink">{item.hostname}</p>
                        <p className="mt-0.5 text-xs text-ink-muted">{item.test_id}</p>
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] font-medium text-ink-secondary">
                      <span className="font-semibold text-ink">{item.method}</span> {item.path}
                    </td>
                    <td className="px-4 py-3.5 text-[12.5px] font-semibold text-ink-muted">
                      {item.agent_id}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusDot tone={getHttpTone(item.status)} label={`HTTP ${item.status}`} />
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-[13px] font-semibold text-ink">
                      {Math.round(item.request_time * 1000)} ms
                    </td>
                    <td className="tabular-nums px-5 py-3.5 text-right text-[12px] text-ink-muted">
                      {formatDateTime(item.event_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <p className="px-6 py-12 text-center text-sm font-medium text-ink-muted">
              Tidak ada event log yang cocok dengan pencarian Anda.
            </p>
          )}
        </Card>

        {selected && (
          <Card className="animate-enter xl:col-span-4">
            <CardContent className="space-y-4 pt-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[12px] font-medium text-ink-muted">Detail event</p>
                  <h2 className="mt-0.5 text-[15px] font-bold text-ink">{selected.hostname}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Tutup detail event"
                  className="touch-target inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                >
                  <Icon name="X" size={16} />
                </button>
              </div>
              <dl className="space-y-3 rounded-xl border border-line-subtle bg-surface-elevated p-4 text-[12.5px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Event ID</dt>
                  <dd className="tabular-nums font-semibold text-ink">{selected.event_id}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Sumber</dt>
                  <dd className="font-semibold text-ink">{selected.source}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Label X-Test-Id</dt>
                  <dd className="font-semibold text-brand-600 dark:text-brand-400">{selected.test_id}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Metode &amp; path</dt>
                  <dd className="font-semibold text-ink">{selected.method} {selected.path}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Status respons</dt>
                  <dd><StatusDot tone={getHttpTone(selected.status)} label={`HTTP ${selected.status}`} /></dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Waktu respons</dt>
                  <dd className="tabular-nums font-semibold text-ink">{Math.round(selected.request_time * 1000)} ms</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Stempel waktu</dt>
                  <dd className="tabular-nums font-semibold text-ink">{formatDateTime(selected.event_at)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Asal data</dt>
                  <dd><DataOriginBadge origin={selected.data_origin} showCode /></dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}