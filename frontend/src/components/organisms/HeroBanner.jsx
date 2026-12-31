import { Link } from 'react-router-dom';
import { formatNumber } from '../../utils/format';
import { Icon } from '../atoms';

function SpaceRadarArt() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{ background: 'var(--hero-radar-glow)' }}
      />
      <div
        className="absolute inset-0 opacity-[0.05] dark:opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--radar-hero-grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--radar-hero-grid-line) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <svg
        viewBox="0 0 360 280"
        fill="none"
        className="absolute -right-8 -bottom-8 h-[280px] w-[360px]"
      >
        <circle
          cx="268"
          cy="224"
          r="56"
          stroke="var(--radar-stroke)"
          className="opacity-30 dark:opacity-45"
          strokeWidth="1.2"
        />
        <circle
          cx="268"
          cy="224"
          r="104"
          stroke="var(--radar-accent)"
          className="opacity-25 dark:opacity-35"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle
          cx="268"
          cy="224"
          r="154"
          stroke="var(--radar-accent-alt)"
          className="opacity-15 dark:opacity-20"
          strokeWidth="1"
        />
        <circle
          cx="268"
          cy="224"
          r="206"
          stroke="var(--radar-stroke)"
          className="opacity-20 dark:opacity-25"
          strokeWidth="1"
        />
        <path
          d="M268 224L138 78"
          stroke="var(--radar-stroke-deep)"
          className="opacity-30 dark:opacity-45"
          strokeWidth="1.25"
        />
        <circle cx="268" cy="224" r="4.5" fill="var(--radar-label)" />
        <circle cx="192" cy="138" r="3.5" fill="var(--radar-accent)" />
        <circle
          cx="142"
          cy="196"
          r="2.5"
          fill="var(--radar-accent-alt)"
          className="opacity-40 dark:opacity-60"
        />
        <circle
          cx="218"
          cy="84"
          r="2"
          fill="var(--radar-accent-alt)"
          className="opacity-35 dark:opacity-50"
        />
      </svg>
    </div>
  );
}

export function HeroBanner({ userName, data, delayMs = 200 }) {
  const displayName = userName?.trim() || 'Pengguna';
  const totalAssets = data?.kpis?.total_assets?.value;
  const onlineCount = data?.kpis?.online_services?.value;
  const totalServices = data?.kpis?.online_services?.total;
  const highRisk = data?.kpis?.high_or_critical_risk?.value;

  return (
    <section
      className="animate-enter relative flex h-full min-h-[256px] flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface-card p-6 text-ink shadow-[var(--shadow-card)] dark:text-white sm:p-7"
      style={{ '--enter-delay': `${delayMs}ms` }}
    >
      <SpaceRadarArt />

      <div className="relative z-10 max-w-md space-y-3">
        <p className="text-[11.5px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
          Pemantauan Laboratorium
        </p>
        <h2 className="text-[26px] font-bold leading-[1.18] tracking-[-0.025em] text-ink dark:text-white sm:text-[28px]">
          {displayName}
        </h2>
        <p className="max-w-[44ch] text-[13.5px] leading-[1.6] text-ink-secondary dark:text-slate-300">
          {data ? (
            <>
              <span className="tabular-nums font-bold text-ink dark:text-white">
                {formatNumber(totalAssets)}
              </span>{' '}
              aset terdaftar sedang dipantau.{' '}
              <span className="tabular-nums font-bold text-ink dark:text-white">
                {formatNumber(onlineCount)} dari {formatNumber(totalServices)}
              </span>{' '}
              layanan target online dan{' '}
              <span className="tabular-nums font-bold text-ink dark:text-white">
                {formatNumber(highRisk)}
              </span>{' '}
              aset berada pada risiko tinggi/kritis.
            </>
          ) : (
            'Ringkasan aset digital, status layanan target, dan distribusi risiko keamanan siber.'
          )}
        </p>
      </div>

      <div className="relative z-10 mt-6 flex flex-wrap items-center gap-4">
        <Link
          to="/assets"
          className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-brand-600 px-4 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 dark:bg-brand-600 dark:hover:bg-brand-500"
        >
          <span>Kelola Aset Digital</span>
          <Icon name="ArrowUpRight" size={15} />
        </Link>
        <Link
          to="/risks"
          className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-line bg-surface-elevated px-3.5 text-[13px] font-semibold text-ink-secondary transition-colors duration-150 hover:border-brand-500/40 hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:border-white/15 dark:bg-white/6 dark:text-slate-200 dark:hover:border-white/25 dark:hover:bg-white/12 dark:hover:text-white"
        >
          <span>Tinjau Risiko</span>
          <Icon name="ChevronRight" size={15} />
        </Link>
      </div>
    </section>
  );
}
