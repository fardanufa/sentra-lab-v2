import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { MOCK_ASSETS } from '../../services/mockModuleData';
import {
  createOwnershipRequest,
  listAssets,
  listOwnershipRequests,
  reviewOwnershipRequest,
} from '../../services/moduleServices';
import { DATA_ORIGINS, ROLES } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';
import { Badge, Button, Card, CardContent, Icon, Input, Spinner } from '../atoms';
import { PageHeader } from '../molecules';

const REQUEST_STATUS_META = {
  pending: { label: 'Menunggu tinjauan', tone: 'blue' },
  approved: { label: 'Disetujui', tone: 'teal' },
  rejected: { label: 'Ditolak', tone: 'red' },
};

const ACTION_META = {
  claim: {
    label: 'Klaim kepemilikan',
    icon: 'ShieldCheck',
    badgeClass: 'bg-[var(--badge-brand-bg)] text-[var(--badge-brand-ink)]',
    iconWrapClass: 'bg-[var(--badge-brand-bg)] text-[var(--badge-brand-ink)]',
  },
  release: {
    label: 'Pelepasan aset',
    icon: 'ArrowUpRight',
    badgeClass: 'bg-[var(--badge-navy-bg)] text-[var(--badge-navy-ink)]',
    iconWrapClass: 'bg-[var(--badge-navy-bg)] text-[var(--badge-navy-ink)]',
  },
};

const SUMMARY_FILL = {
  all: 'bg-[var(--stat-indigo-bg)] border-[var(--stat-indigo-border)]',
  pending: 'bg-[var(--stat-blue-bg)] border-[var(--stat-blue-border)]',
  approved: 'bg-[var(--stat-slate-bg)] border-[var(--stat-slate-border)]',
  rejected: 'bg-[var(--stat-navy-bg)] border-[var(--stat-navy-border)]',
};

export function GovernancePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === ROLES.ADMIN;
  const canSubmit = user?.role === ROLES.PIC || isAdmin;

  const [requests, setRequests] = useState([]);
  const [assets, setAssets] = useState(MOCK_ASSETS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [assetId, setAssetId] = useState(MOCK_ASSETS[0]?.id || 'AST-001');
  const [action, setAction] = useState('claim');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [requestRes, assetRes] = await Promise.all([
        listOwnershipRequests({ limit: 100 }),
        listAssets({ limit: 100, user }),
      ]);
      setRequests(requestRes.data || []);
      const assetRows = assetRes.data || [];
      if (assetRows.length) {
        setAssets(assetRows);
        setAssetId((prev) => (assetRows.some((a) => a.id === prev) ? prev : assetRows[0].id));
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat data tata kelola.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(
    () => ({
      all: requests.length,
      pending: requests.filter((r) => r.status === 'pending').length,
      approved: requests.filter((r) => r.status === 'approved').length,
      rejected: requests.filter((r) => r.status === 'rejected').length,
    }),
    [requests]
  );

  const filtered = useMemo(() => {
    if (!statusFilter) return requests;
    return requests.filter((r) => r.status === statusFilter);
  }, [requests, statusFilter]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!reason.trim() || busy) return;
    const asset = assets.find((a) => a.id === assetId);
    setBusy(true);
    setError('');
    try {
      const res = await createOwnershipRequest({
        asset_id: assetId,
        action,
        reason: reason.trim(),
      });
      const next = {
        id: Date.now(),
        asset_id: assetId,
        hostname: asset?.hostname || assetId,
        requester_name: user?.name || 'Pengguna Lab',
        unit_name: user?.unit_name || 'Unit Teknologi Informasi',
        action,
        reason: reason.trim(),
        status: 'pending',
        reviewer_name: null,
        created_at: new Date().toISOString(),
        data_origin: DATA_ORIGINS.SYNTHETIC,
        ...(res.data || {}),
      };
      setRequests((prev) => [next, ...prev]);
      setReason('');
      setShowForm(false);
      setFeedback(
        `Pengajuan ${(ACTION_META[action]?.label || action).toLowerCase()} untuk ${next.hostname} telah dikirim.`
      );
    } catch (err) {
      setError(err.message || 'Gagal mengirim pengajuan.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDecision(id, decision) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await reviewOwnershipRequest(id, { status: decision });
      setRequests((prev) =>
        prev.map((row) =>
          row.id === id
            ? {
                ...row,
                status: decision,
                reviewer_name: user?.name || 'Admin SENTRA',
                ...(res.data || {}),
              }
            : row
        )
      );
      setFeedback(decision === 'approved' ? 'Pengajuan telah disetujui.' : 'Pengajuan telah ditolak.');
    } catch (err) {
      setError(err.message || 'Gagal memproses pengajuan.');
    } finally {
      setBusy(false);
    }
  }

  const selectClass =
    'h-10 rounded-lg border border-line-strong bg-surface-card px-3 text-[13px] font-medium text-ink shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-brand-500/50 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

  const summaryCards = [
    { key: '', styleKey: 'all', label: 'Total Pengajuan', value: counts.all, caption: 'Semua catatan aktif', icon: 'FileCheck2' },
    { key: 'pending', styleKey: 'pending', label: 'Menunggu Tinjauan', value: counts.pending, caption: 'Perlu keputusan admin', icon: 'Clock' },
    { key: 'approved', styleKey: 'approved', label: 'Disetujui', value: counts.approved, caption: 'Kepemilikan diperbarui', icon: 'CheckCircle2' },
    { key: 'rejected', styleKey: 'rejected', label: 'Ditolak', value: counts.rejected, caption: 'Perlu revisi pengajuan', icon: 'XCircle' },
  ];

  const filterTabs = [
    { key: '', label: 'Semua', count: counts.all },
    { key: 'pending', label: 'Menunggu', count: counts.pending },
    { key: 'approved', label: 'Disetujui', count: counts.approved },
    { key: 'rejected', label: 'Ditolak', count: counts.rejected },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tata Kelola"
        description="Alur pengajuan klaim dan pelepasan kepemilikan aset digital antar unit laboratorium."
        actions={
          <>
            {canSubmit && (
              <Button size="sm" onClick={() => setShowForm((v) => !v)}>
                <Icon name={showForm ? 'X' : 'Plus'} size={15} />
                <span>{showForm ? 'Tutup form' : 'Ajukan perubahan'}</span>
              </Button>
            )}
          </>
        }
      />

      {error && (
        <div role="alert" className="rounded-xl border border-risk-critical-border bg-risk-critical-bg px-4 py-3 text-sm font-medium text-risk-critical-ink">
          {error}
        </div>
      )}

      {loading && (
        <div className="surface-card flex items-center justify-center gap-3 py-12 text-sm font-medium text-ink-secondary">
          <Spinner />
          Memuat pengajuan kepemilikan...
        </div>
      )}

      {feedback && (
        <div className="animate-enter flex items-center justify-between gap-3 rounded-xl bg-[var(--badge-brand-bg)] px-4 py-3 text-[13px] font-medium text-[var(--badge-brand-ink)]">
          <div className="flex items-center gap-2">
            <Icon name="CheckCircle2" size={16} />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback('')}
            aria-label="Tutup pemberitahuan"
            className="touch-target inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Icon name="X" size={16} />
          </button>
        </div>
      )}

      {/* Solid full-color summary cards (purple/dark-purple family) */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {summaryCards.map((item) => {
          const isActive = statusFilter === item.key;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              className={`flex flex-col justify-between rounded-2xl border p-5 text-left text-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-app ${SUMMARY_FILL[item.styleKey]} ${
                isActive ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-surface-app' : ''
              }`}
            >
              <div className="flex w-full items-start justify-between gap-3">
                <p className="text-[12.5px] font-semibold text-white/88">{item.label}</p>
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/16 text-white">
                  <Icon name={item.icon} size={17} strokeWidth={1.9} />
                </span>
              </div>
              <div className="mt-3">
                <p className="tabular-nums text-[28px] font-bold leading-none tracking-[-0.03em] text-white">
                  {item.value}
                </p>
                <p className="mt-1.5 text-xs font-medium text-white/90">{item.caption}</p>
              </div>
            </button>
          );
        })}
      </div>

      {showForm && canSubmit && (
        <Card className="animate-enter">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--badge-brand-bg)] text-[var(--badge-brand-ink)]">
                <Icon name="FileCheck2" size={18} />
              </span>
              <div>
                <h2 className="text-[15.5px] font-bold text-ink">Formulir pengajuan kepemilikan</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-muted">
                  Pengajuan baru akan masuk ke antrean tinjauan Admin (simulasi lokal).
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="space-y-1.5 md:col-span-4">
                <label htmlFor="gov-asset" className="text-[12px] font-semibold text-ink-secondary">
                  Aset digital
                </label>
                <select
                  id="gov-asset"
                  value={assetId}
                  onChange={(e) => setAssetId(e.target.value)}
                  className={`${selectClass} w-full`}
                >
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.id} — {a.hostname}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 md:col-span-3">
                <label htmlFor="gov-action" className="text-[12px] font-semibold text-ink-secondary">
                  Jenis pengajuan
                </label>
                <select
                  id="gov-action"
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                  className={`${selectClass} w-full`}
                >
                  <option value="claim">Klaim kepemilikan</option>
                  <option value="release">Pelepasan aset</option>
                </select>
              </div>

              <div className="space-y-1.5 md:col-span-3">
                <label htmlFor="gov-reason" className="text-[12px] font-semibold text-ink-secondary">
                  Alasan perubahan
                </label>
                <Input
                  id="gov-reason"
                  placeholder="Contoh: Pemindahan tanggung jawab unit"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </div>

              <div className="flex items-end md:col-span-2">
                <Button type="submit" className="w-full" disabled={busy}>
                  <Icon name="Check" size={15} />
                  <span>Kirim</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line bg-surface-elevated px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15.5px] font-bold text-ink">Daftar pengajuan</h2>
            <p className="mt-0.5 text-[12.5px] text-ink-muted">
              Menampilkan {filtered.length} dari {requests.length} catatan pengajuan kepemilikan
            </p>
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-line bg-surface-card p-1"
            role="group"
            aria-label="Filter status pengajuan"
          >
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
                    active
                      ? 'bg-[var(--badge-brand-bg)] text-[var(--badge-brand-ink)]'
                      : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                      active ? 'bg-white/22 text-white' : 'bg-surface-muted text-ink-muted'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-line-subtle">
          {filtered.map((item) => {
            const meta = REQUEST_STATUS_META[item.status] || REQUEST_STATUS_META.pending;
            const actionMeta = ACTION_META[item.action] || ACTION_META.claim;
            return (
              <div
                key={item.id}
                className="flex items-start gap-4 px-5 py-5 transition-colors hover:bg-surface-elevated/70"
              >
                <span
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${actionMeta.iconWrapClass}`}
                >
                  <Icon name={actionMeta.icon} size={18} strokeWidth={1.9} />
                </span>

                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${actionMeta.badgeClass}`}
                      >
                        {actionMeta.label}
                      </span>
                      <span className="tabular-nums rounded-md border border-line bg-surface-elevated px-2 py-0.5 text-[11px] font-semibold text-ink-secondary">
                        {item.asset_id}
                      </span>
                      <span className="tabular-nums text-[12px] font-medium text-ink-muted">
                        {formatDateTime(item.created_at)}
                      </span>
                    </div>

                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>

                  <h3 className="text-[15px] font-bold leading-snug tracking-[-0.01em] text-ink">
                    {item.hostname}
                  </h3>

                  <p className="rounded-xl border border-line-subtle bg-surface-elevated px-4 py-2.5 text-[12.5px] leading-relaxed text-ink-secondary">
                    {item.reason}
                  </p>

                  <div className="flex flex-col gap-3 pt-0.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="Users" size={13} className="shrink-0 text-ink-muted" />
                        <span>
                          Diajukan oleh{' '}
                          <span className="font-semibold text-ink-secondary">{item.requester_name}</span>{' '}
                          ({item.unit_name})
                        </span>
                      </span>
                      {item.reviewer_name && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-brand-700 dark:text-brand-300">
                          <Icon name="CheckCheck" size={13} className="shrink-0" />
                          <span>Ditinjau oleh {item.reviewer_name}</span>
                        </span>
                      )}
                    </div>

                    {isAdmin && item.status === 'pending' && (
                      <div className="flex shrink-0 items-center gap-2">
                        <Button size="sm" disabled={busy} onClick={() => handleDecision(item.id, 'approved')}>
                          <Icon name="Check" size={14} />
                          <span>Setujui</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busy}
                          onClick={() => handleDecision(item.id, 'rejected')}
                        >
                          <Icon name="X" size={14} />
                          <span>Tolak</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface-elevated text-ink-muted">
                <Icon name="FileCheck2" size={20} />
              </span>
              <p className="text-sm font-semibold text-ink">Tidak ada pengajuan</p>
              <p className="text-xs text-ink-muted">
                Belum ada catatan pengajuan untuk filter status yang dipilih.
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
