import { useCallback, useEffect, useMemo, useState } from 'react';
import { listRisks } from '../../services/moduleServices';
import { Badge, Card, DataOriginBadge, Icon, Spinner } from '../atoms';
import { PageHeader } from '../molecules';

function toScore(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function formatComponent(value) {
  const number = toScore(value);
  return number === null ? '—' : number.toFixed(2);
}

const RISK_HIGHLIGHT = {
  kritis: {
    label: 'Kritis',
    rowClass:
      'border-[var(--row-critical-ring)] bg-[var(--row-critical-bg)] hover:bg-[var(--row-critical-hover)]',
    ink: 'text-[var(--row-critical-ink)]',
    muted: 'text-[var(--row-critical-muted)]',
    iconClass:
      'border-[var(--row-critical-icon-border)] bg-[var(--row-critical-icon-bg)] text-[var(--row-critical-icon-ink)]',
    pillClass: 'bg-[var(--row-critical-pill-bg)] text-[var(--row-critical-pill-ink)]',
    trackClass: 'bg-[var(--row-critical-track)]',
    barClass: 'bg-[var(--row-critical-bar)]',
    rankPill:
      'border border-[var(--row-critical-icon-border)] bg-[var(--rank-critical-bg)] text-[var(--rank-critical-ink)]',
  },
  tinggi: {
    label: 'Tinggi',
    rowClass:
      'border-[var(--row-high-ring)] bg-[var(--row-high-bg)] hover:bg-[var(--row-high-hover)]',
    ink: 'text-[var(--row-high-ink)]',
    muted: 'text-[var(--row-high-muted)]',
    iconClass:
      'border-[var(--row-high-icon-border)] bg-[var(--row-high-icon-bg)] text-[var(--row-high-icon-ink)]',
    pillClass: 'bg-[var(--row-high-pill-bg)] text-[var(--row-high-pill-ink)]',
    trackClass: 'bg-[var(--row-high-track)]',
    barClass: 'bg-[var(--row-high-bar)]',
    rankPill:
      'border border-[var(--row-high-icon-border)] bg-[var(--rank-high-bg)] text-[var(--rank-high-ink)]',
  },
  sedang: {
    label: 'Sedang',
    rowClass:
      'border-[var(--row-medium-ring)] bg-[var(--row-medium-bg)] hover:bg-[var(--row-medium-hover)]',
    ink: 'text-[var(--row-medium-ink)]',
    muted: 'text-[var(--row-medium-muted)]',
    iconClass:
      'border-[var(--row-medium-icon-border)] bg-[var(--row-medium-icon-bg)] text-[var(--row-medium-icon-ink)]',
    pillClass: 'bg-[var(--row-medium-pill-bg)] text-[var(--row-medium-pill-ink)]',
    trackClass: 'bg-[var(--row-medium-track)]',
    barClass: 'bg-[var(--row-medium-bar)]',
    rankPill:
      'border border-[var(--row-medium-icon-border)] bg-[var(--rank-medium-bg)] text-[var(--rank-medium-ink)]',
  },
  rendah: {
    label: 'Rendah',
    rowClass:
      'border-[var(--row-low-ring)] bg-[var(--row-low-bg)] hover:bg-[var(--row-low-hover)]',
    ink: 'text-[var(--row-low-ink)]',
    muted: 'text-[var(--row-low-muted)]',
    iconClass:
      'border-[var(--row-low-icon-border)] bg-[var(--row-low-icon-bg)] text-[var(--row-low-icon-ink)]',
    pillClass: 'bg-[var(--row-low-pill-bg)] text-[var(--row-low-pill-ink)]',
    trackClass: 'bg-[var(--row-low-track)]',
    barClass: 'bg-[var(--row-low-bar)]',
    rankPill:
      'border border-[var(--row-low-icon-border)] bg-[var(--rank-low-bg)] text-[var(--rank-low-ink)]',
  },
};

const LEVEL_TABS = [
  { key: '', label: 'Semua' },
  { key: 'kritis', label: 'Kritis' },
  { key: 'tinggi', label: 'Tinggi' },
  { key: 'sedang', label: 'Sedang' },
  { key: 'rendah', label: 'Rendah' },
];

export function RisksPage() {
  const [risks, setRisks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [levelFilter, setLevelFilter] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listRisks();
      setRisks(res.data || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat skor risiko.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(
    () => ({
      '': risks.length,
      kritis: risks.filter((r) => r.risk_level === 'kritis').length,
      tinggi: risks.filter((r) => r.risk_level === 'tinggi').length,
      sedang: risks.filter((r) => r.risk_level === 'sedang').length,
      rendah: risks.filter((r) => r.risk_level === 'rendah').length,
    }),
    [risks]
  );

  const filtered = useMemo(() => {
    const sorted = [...risks].sort(
      (a, b) => (toScore(b.risk_score) ?? -1) - (toScore(a.risk_score) ?? -1)
    );
    if (!levelFilter) return sorted;
    return sorted.filter((item) => item.risk_level === levelFilter);
  }, [risks, levelFilter]);

  const avgScore = useMemo(() => {
    const scored = risks.map((r) => toScore(r.risk_score)).filter((v) => v !== null);
    if (!scored.length) return 0;
    return Math.round((scored.reduce((s, v) => s + v, 0) / scored.length) * 10) / 10;
  }, [risks]);

  const highCount = counts.kritis + counts.tinggi;
  const maxScore = useMemo(() => {
    const scored = risks.map((r) => toScore(r.risk_score)).filter((v) => v !== null);
    return scored.length ? Math.max(...scored) : 0;
  }, [risks]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risiko"
        description="Pemeringkatan skor risiko aset berdasarkan komponen kerentanan (V), kritikalitas (K), dan downtime (U)."
      />

      {error && (
        <div role="alert" className="rounded-xl border border-risk-critical-border bg-risk-critical-bg px-4 py-3 text-sm font-medium text-risk-critical-ink">
          {error}
        </div>
      )}

      {loading && (
        <div className="surface-card flex items-center justify-center gap-3 py-12 text-sm font-medium text-ink-secondary">
          <Spinner />
          Memuat skor risiko...
        </div>
      )}

      {/* Solid full-color summary cards (purple family, no gradient/top-bar) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[var(--stat-indigo-border)] bg-[var(--stat-indigo-bg)] p-5 text-white shadow-[var(--shadow-card)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12.5px] font-semibold text-white/88">Rata-rata skor risiko</p>
              <p className="tabular-nums mt-2 text-[30px] font-bold leading-none tracking-[-0.03em]">
                {avgScore.toFixed(1)}
                <span className="ml-1.5 text-[13px] font-semibold tracking-normal text-white/80">/ 100</span>
              </p>
              <p className="mt-2 text-[11.5px] font-medium text-white/80">
                Skor tertinggi:{' '}
                <span className="tabular-nums font-bold text-white">{maxScore.toFixed(1)}</span>
              </p>
            </div>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/16 text-white">
              <Icon name="BarChart3" size={18} strokeWidth={1.9} />
            </span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20">
            <div
              className="animate-bar-x h-full rounded-full bg-white"
              style={{ width: `${Math.min(100, avgScore)}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--stat-navy-border)] bg-[var(--stat-navy-bg)] p-5 text-white shadow-[var(--shadow-card)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12.5px] font-semibold text-white/88">
                Aset prioritas (Tinggi / Kritis)
              </p>
              <p className="tabular-nums mt-2 text-[30px] font-bold leading-none tracking-[-0.03em]">
                {highCount}
                <span className="ml-2 text-[13px] font-semibold tracking-normal text-white/75">
                  dari {risks.length} aset
                </span>
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <Badge tone="red">{counts.kritis} kritis</Badge>
                <Badge tone="orange">{counts.tinggi} tinggi</Badge>
              </div>
            </div>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/14 text-white">
              <Icon name="ShieldAlert" size={18} strokeWidth={1.9} />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--stat-blue-border)] bg-[var(--stat-blue-bg)] p-5 text-white shadow-[var(--shadow-card)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12.5px] font-semibold text-white/88">Bobot formula risiko</p>
              <p className="tabular-nums mt-2 text-[14px] font-bold text-white">
                R = 100 × (0,50V + 0,30K + 0,20U)
              </p>
            </div>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/16 text-white">
              <Icon name="Activity" size={18} strokeWidth={1.9} />
            </span>
          </div>

          <div className="mt-4 space-y-2">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/18">
              <span className="h-full bg-white" style={{ width: '50%' }} title="Kerentanan 50%" />
              <span className="h-full bg-brand-300" style={{ width: '30%' }} title="Kritikalitas 30%" />
              <span className="h-full bg-[var(--chart-accent-light)]" style={{ width: '20%' }} title="Downtime 20%" />
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-white/90">
              <span>V 50%</span>
              <span>K 30%</span>
              <span>U 20%</span>
            </div>
          </div>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line bg-surface-elevated px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15.5px] font-bold text-ink">Peringkat risiko aset</h2>
              <DataOriginBadge origin="DERIVED_LAB" showCode />
            </div>
            <p className="mt-0.5 text-[12.5px] text-ink-muted">
              Urutan prioritas penanganan disorot sesuai tingkat risiko masing-masing aset
            </p>
          </div>

          <div
            className="flex w-full flex-wrap items-center gap-1 rounded-xl border border-line bg-surface-card p-1 lg:w-auto"
            role="group"
            aria-label="Filter tingkat risiko"
          >
            {LEVEL_TABS.map((tab) => {
              const active = levelFilter === tab.key;
              return (
                <button
                  key={tab.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLevelFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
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
                    {counts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto p-4">
          <div className="min-w-[760px] space-y-2.5">
            {/* Symmetrical column header */}
            <div className="grid grid-cols-[44px_minmax(220px,1fr)_76px_76px_76px_96px_192px] items-center gap-3 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              <span className="text-center">#</span>
              <span>Aset</span>
              <span className="text-center">V (50%)</span>
              <span className="text-center">K (30%)</span>
              <span className="text-center">U (20%)</span>
              <span className="text-center">Tingkat</span>
              <span className="text-left">Skor akhir</span>
            </div>

            {filtered.map((item, idx) => {
              const highlight = RISK_HIGHLIGHT[item.risk_level] || RISK_HIGHLIGHT.rendah;
              const score = toScore(item.risk_score);
              const levelLabel = item.risk_level ? highlight.label : 'Belum tersedia';
              return (
                <div
                  key={item.asset_id}
                  className={`grid grid-cols-[44px_minmax(220px,1fr)_76px_76px_76px_96px_192px] items-center gap-3 rounded-xl border px-4 py-3.5 transition-colors ${highlight.rowClass}`}
                >
                  <div className="flex justify-center">
                    <span
                      className={`tabular-nums inline-flex h-8 w-8 items-center justify-center rounded-lg text-[12px] font-bold ${highlight.rankPill}`}
                    >
                      {idx + 1}
                    </span>
                  </div>

                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${highlight.iconClass}`}
                    >
                      <Icon name="Globe" size={16} strokeWidth={1.85} />
                    </span>
                    <div className="min-w-0">
                      <p className={`truncate text-[13.5px] font-bold ${highlight.ink}`}>
                        {item.name || item.asset_name}
                      </p>
                      <p className={`mt-0.5 truncate text-[12px] font-medium ${highlight.muted}`}>
                        {item.hostname} &middot; {item.unit_name}
                      </p>
                    </div>
                  </div>

                  <span className={`tabular-nums text-center text-[13px] font-semibold ${highlight.ink}`}>
                    {formatComponent(item.v_value)}
                  </span>
                  <span className={`tabular-nums text-center text-[13px] font-semibold ${highlight.ink}`}>
                    {formatComponent(item.k_value)}
                  </span>
                  <span className={`tabular-nums text-center text-[13px] font-semibold ${highlight.ink}`}>
                    {formatComponent(item.u_value)}
                  </span>

                  <div className="flex justify-center">
                    <span
                      className={`inline-flex w-[82px] items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold leading-none ${highlight.pillClass}`}
                    >
                      {levelLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`tabular-nums inline-flex w-[52px] shrink-0 justify-center rounded-lg px-2 py-1 text-[13px] font-bold leading-none ${highlight.pillClass}`}
                    >
                      {score === null ? '—' : score.toFixed(1)}
                    </span>
                    <div className={`h-2.5 flex-1 overflow-hidden rounded-full ${highlight.trackClass}`}>
                      <div
                        className={`animate-bar-x h-full rounded-full ${highlight.barClass}`}
                        style={{
                          width: `${Math.min(100, score ?? 0)}%`,
                          '--enter-delay': `${120 + idx * 45}ms`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            {filtered.length === 0 && (
              <div className="rounded-xl border border-line bg-surface-elevated px-6 py-12 text-center text-sm font-medium text-ink-muted">
                Tidak ada aset pada tingkat risiko yang dipilih.
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
