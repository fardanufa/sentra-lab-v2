import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { listVulnerabilities, updateVulnerability } from '../../services/moduleServices';
import { ROLES } from '../../utils/constants';
import { Badge, Button, Card, DataOriginBadge, Icon, Spinner } from '../atoms';
import { PageHeader, SearchBar } from '../molecules';

const STATUS_META = {
  terbuka: {
    label: 'Terbuka',
    caption: 'Menunggu penanganan',
    tone: 'red',
    icon: 'AlertCircle',
    cardClass: 'border-[var(--stat-indigo-border)] bg-[var(--stat-indigo-bg)]',
  },
  ditangani: {
    label: 'Ditangani',
    caption: 'Dalam proses perbaikan',
    tone: 'yellow',
    icon: 'Clock',
    cardClass: 'border-[var(--stat-blue-border)] bg-[var(--stat-blue-bg)]',
  },
  menunggu_verifikasi: {
    label: 'Menunggu verifikasi',
    caption: 'Perlu cek ulang admin',
    tone: 'purple',
    icon: 'Shield',
    cardClass: 'border-[var(--stat-slate-border)] bg-[var(--stat-slate-bg)]',
  },
  ditutup: {
    label: 'Ditutup',
    caption: 'Remediasi terverifikasi',
    tone: 'green',
    icon: 'CheckCircle2',
    cardClass: 'border-[var(--stat-navy-border)] bg-[var(--stat-navy-bg)]',
  },
};

const LEVEL_HIGHLIGHT = {
  kritis: {
    label: 'Kritis',
    scoreClass: 'bg-[#8f0000] text-white',
  },
  tinggi: {
    label: 'Tinggi',
    scoreClass: 'bg-[#ea6a00] text-white',
  },
  sedang: {
    label: 'Sedang',
    scoreClass: 'bg-[#c79c00] text-white',
  },
  rendah: {
    label: 'Rendah',
    scoreClass: 'bg-[#15803d] text-white',
  },
};

function scoreToLevel(score) {
  if (score >= 9.0) return 'kritis';
  if (score >= 7.0) return 'tinggi';
  if (score >= 4.0) return 'sedang';
  return 'rendah';
}

export function VulnerabilitiesPage() {
  const { user } = useAuth();
  const canEdit = user?.role === ROLES.ADMIN || user?.role === ROLES.PIC;
  const isAdmin = user?.role === ROLES.ADMIN;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listVulnerabilities({ limit: 100 });
      setItems(res.data || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat temuan kerentanan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const scopedItems = useMemo(() => {
    if (isAdmin || !user?.unit_id) return items;
    return items.filter((item) => Number(item.unit_id) === Number(user.unit_id));
  }, [items, isAdmin, user]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedItems.filter((item) => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.sim_code.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.hostname.toLowerCase().includes(q)
      );
    });
  }, [scopedItems, search, statusFilter]);

  const counts = useMemo(
    () => ({
      terbuka: scopedItems.filter((i) => i.status === 'terbuka').length,
      ditangani: scopedItems.filter((i) => i.status === 'ditangani').length,
      menunggu_verifikasi: scopedItems.filter((i) => i.status === 'menunggu_verifikasi').length,
      ditutup: scopedItems.filter((i) => i.status === 'ditutup').length,
    }),
    [scopedItems]
  );

  async function updateStatus(id, nextStatus) {
    const payload = {
      status: nextStatus,
      ...(nextStatus === 'menunggu_verifikasi'
        ? { remediation_evidence: 'Perbaikan telah diterapkan pada konfigurasi lab.' }
        : {}),
    };
    setBusyId(id);
    setError('');
    try {
      const res = await updateVulnerability(id, payload);
      setItems((prev) =>
        prev.map((row) => (row.id === id ? { ...row, ...payload, ...(res.data || {}) } : row))
      );
    } catch (err) {
      setError(err.message || 'Gagal memperbarui status temuan.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kerentanan"
        description="Pelacakan temuan simulasi laboratorium (SIM-VULN-*) dan alur verifikasi remediasi."
      />

      {error && (
        <div role="alert" className="rounded-xl border border-risk-critical-border bg-risk-critical-bg px-4 py-3 text-sm font-medium text-risk-critical-ink">
          {error}
        </div>
      )}

      {loading && (
        <div className="surface-card flex items-center justify-center gap-3 py-12 text-sm font-medium text-ink-secondary">
          <Spinner />
          Memuat temuan kerentanan...
        </div>
      )}

      {/* Solid full-color purple-family status summary cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Object.entries(STATUS_META).map(([key, meta]) => {
          const active = statusFilter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter((prev) => (prev === key ? '' : key))}
              className={`flex flex-col justify-between rounded-2xl border p-5 text-left text-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-app ${meta.cardClass} ${
                active ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-surface-app' : ''
              }`}
            >
              <div className="flex w-full items-start justify-between gap-2.5">
                <p className="text-[12.5px] font-semibold text-white/88">{meta.label}</p>
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/16 text-white">
                  <Icon name={meta.icon} size={17} strokeWidth={1.9} />
                </span>
              </div>
              <div className="mt-3">
                <p className="tabular-nums text-[28px] font-bold leading-none tracking-[-0.03em] text-white">
                  {counts[key]}
                </p>
                <p className="mt-1.5 text-xs font-medium text-white/90">{meta.caption}</p>
              </div>
            </button>
          );
        })}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line bg-surface-elevated px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            id="vuln-search"
            value={search}
            onChange={setSearch}
            placeholder="Cari kode temuan, judul, atau aset"
            className="w-full sm:w-80"
          />
          <div className="flex w-full items-center gap-2.5 sm:w-auto">
            {statusFilter && (
              <Button variant="ghost" size="sm" onClick={() => setStatusFilter('')}>
                <Icon name="X" size={14} />
                <span>Reset</span>
              </Button>
            )}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter status remediasi"
              className="h-10 w-full rounded-lg border border-line-strong bg-surface-card pl-3 pr-8 text-[13px] font-medium text-ink shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-brand-500/50 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20 sm:w-auto"
            >
              <option value="">Semua status ({scopedItems.length})</option>
              <option value="terbuka">Terbuka ({counts.terbuka})</option>
              <option value="ditangani">Ditangani ({counts.ditangani})</option>
              <option value="menunggu_verifikasi">
                Menunggu verifikasi ({counts.menunggu_verifikasi})
              </option>
              <option value="ditutup">Ditutup ({counts.ditutup})</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 p-4">
          {filtered.map((item) => {
            const statusMeta = STATUS_META[item.status] || STATUS_META.terbuka;
            const level = scoreToLevel(item.score);
            const levelMeta = LEVEL_HIGHLIGHT[level] || LEVEL_HIGHLIGHT.rendah;

            const hasAction =
              (canEdit && (item.status === 'terbuka' || item.status === 'ditangani')) ||
              (isAdmin && item.status === 'menunggu_verifikasi');

            return (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-surface-card p-4 transition-colors hover:border-line-strong hover:bg-surface-elevated sm:p-5 lg:grid-cols-[64px_minmax(0,1fr)_172px] lg:items-center lg:gap-5"
              >
                {/* Col 1: Colored severity score tile */}
                <div className="flex items-center gap-3.5 lg:block">
                  <div
                    className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl shadow-sm ${levelMeta.scoreClass}`}
                    title={`Skor kerentanan ${item.score.toFixed(1)} (${levelMeta.label})`}
                  >
                    <span className="tabular-nums text-[18px] font-extrabold leading-none">
                      {item.score.toFixed(1)}
                    </span>
                    <span className="mt-1 text-[11px] font-bold uppercase tracking-wider opacity-95">
                      {levelMeta.label}
                    </span>
                  </div>

                  {/* Mobile inline status pill next to score tile */}
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 lg:hidden">
                    <span className="tabular-nums rounded-md border border-line bg-surface-elevated px-2 py-0.5 text-[11px] font-semibold text-ink-secondary">
                      {item.sim_code}
                    </span>
                    <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                  </div>
                </div>

                {/* Col 2: Balanced title + description + metadata rail */}
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[15px] font-bold leading-snug tracking-[-0.01em] text-ink">
                      {item.title}
                    </h3>
                  </div>

                  <p className="text-[13px] leading-relaxed text-ink-secondary">
                    {item.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-[12px] text-ink-muted">
                    <span className="tabular-nums hidden rounded-md border border-line bg-surface-elevated px-2 py-0.5 text-[11px] font-semibold text-ink-secondary lg:inline-flex">
                      {item.sim_code}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
                      <Icon name="Globe" size={13} className="text-ink-muted" />
                      {item.hostname}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Icon name="Users" size={12.5} className="shrink-0 text-ink-muted" />
                      <span>{item.unit_name}</span>
                    </span>
                    <DataOriginBadge origin={item.data_origin} showCode />
                  </div>

                  {item.remediation_evidence && (
                    <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-line bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink-secondary">
                      <Icon name="FileCheck2" size={14} className="shrink-0 text-brand-600 dark:text-brand-400" />
                      <span>Bukti: {item.remediation_evidence}</span>
                    </div>
                  )}
                </div>

                {/* Col 3: Fixed-width symmetrical status + action rail */}
                <div className="flex flex-col gap-2 lg:w-[172px] lg:justify-center">
                  <div className="hidden lg:flex">
                    <Badge tone={statusMeta.tone} className="w-full justify-center py-1.5">
                      {statusMeta.label}
                    </Badge>
                  </div>

                  {canEdit && item.status === 'terbuka' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full justify-center"
                      disabled={busyId === item.id}
                      onClick={() => updateStatus(item.id, 'ditangani')}
                    >
                      <Icon name="Pencil" size={13} />
                      <span>Mulai tangani</span>
                    </Button>
                  )}
                  {canEdit && item.status === 'ditangani' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full justify-center"
                      disabled={busyId === item.id}
                      onClick={() => updateStatus(item.id, 'menunggu_verifikasi')}
                    >
                      <Icon name="ShieldCheck" size={14} />
                      <span>Ajukan verifikasi</span>
                    </Button>
                  )}
                  {isAdmin && item.status === 'menunggu_verifikasi' && (
                    <Button
                      size="sm"
                      className="w-full justify-center"
                      disabled={busyId === item.id}
                      onClick={() => updateStatus(item.id, 'ditutup')}
                    >
                      <Icon name="Check" size={14} />
                      <span>Verifikasi tutup</span>
                    </Button>
                  )}
                  {!hasAction && (
                    <span className="hidden text-center text-[11.5px] font-medium text-ink-muted lg:block">
                      Selesai diverifikasi
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface-elevated text-ink-muted">
                <Icon name="ShieldCheck" size={20} />
              </span>
              <p className="text-sm font-semibold text-ink">Tidak ada temuan</p>
              <p className="text-xs text-ink-muted">
                Tidak ada temuan kerentanan yang cocok dengan filter atau kata kunci saat ini.
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
