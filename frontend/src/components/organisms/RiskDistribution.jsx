import { RISK_LEVELS, RISK_ORDER } from '../../utils/risk';

const RING_RADIUS = 46;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function RiskDistribution({ items = [], delayMs = 300 }) {
  const countByLevel = items.reduce((acc, item) => {
    acc[item.level] = Number(item.count) || 0;
    return acc;
  }, {});

  const total = RISK_ORDER.reduce((sum, level) => sum + (countByLevel[level] || 0), 0);
  const maxCount = Math.max(1, ...RISK_ORDER.map((level) => countByLevel[level] || 0));
  const safeCount = (countByLevel.rendah || 0) + (countByLevel.sedang || 0);
  const safeRatio = total > 0 ? safeCount / total : 0;
  const ringOffset = RING_CIRCUMFERENCE * (1 - safeRatio);

  return (
    <section
      className="surface-card surface-card-interactive animate-enter flex h-full flex-col justify-between p-6"
      style={{ '--enter-delay': `${delayMs}ms` }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[16px] font-bold tracking-[-0.015em] text-ink">
            Distribusi risiko
          </h2>
          <p className="mt-0.5 text-[12px] font-medium text-ink-muted">
            R = 100 × (0,50V + 0,30K + 0,20U)
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 items-center gap-5 sm:grid-cols-[minmax(0,1fr)_124px]">
        <div className="space-y-3">
          {RISK_ORDER.map((level, idx) => {
            const meta = RISK_LEVELS[level];
            const count = countByLevel[level] || 0;
            const widthPct = count > 0 ? Math.round((count / maxCount) * 100) : 0;

            return (
              <div key={level} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    <span
                      className={`h-2.5 w-2.5 rounded-[3px] ${meta.dotClass}`}
                      aria-hidden="true"
                    />
                    {meta.label}
                  </span>
                  <span className="tabular-nums font-bold text-ink">{count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-[4px] bg-surface-muted">
                  {widthPct > 0 && (
                    <div
                      className="animate-bar-x h-full min-w-[4px] rounded-[4px]"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: meta.color,
                        '--enter-delay': `${200 + idx * 60}ms`,
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="relative mx-auto flex h-[116px] w-[116px] items-center justify-center">
          <svg
            viewBox="0 0 112 112"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`${total} aset dinilai, ${Math.round(safeRatio * 100)} persen berada di level rendah atau sedang`}
          >
            <circle
              cx="56"
              cy="56"
              r={RING_RADIUS}
              fill="none"
              stroke="var(--line)"
              strokeWidth="10"
            />
            <circle
              cx="56"
              cy="56"
              r={RING_RADIUS}
              fill="none"
              stroke="var(--chart-stroke)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              className="animate-arc-draw"
              style={{
                '--sentra-dash-len': RING_CIRCUMFERENCE,
                '--sentra-dash-target': ringOffset,
              }}
            />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="tabular-nums text-[26px] font-bold leading-none tracking-[-0.03em] text-ink">
              {total}
            </span>
            <span className="mt-1 text-[11px] font-semibold text-ink-muted">dinilai</span>
          </div>
        </div>
      </div>

      <p className="mt-5 border-t border-line-subtle pt-3 text-[12px] font-semibold text-ink-secondary">
        <span className="text-brand-600 dark:text-brand-400">{Math.round(safeRatio * 100)}%</span> layanan berada pada level rendah atau sedang.
      </p>
    </section>
  );
}
