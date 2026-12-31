import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { useTheme } from '../../hooks/useTheme';
import { formatNumber } from '../../utils/format';

function BarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface-card px-3 py-2 text-xs text-ink shadow-lg dark:border-line-tooltip-dark dark:bg-surface-well dark:text-white">
      <p className="text-[11px] font-medium text-ink-muted dark:text-slate-400">Pukul {label}</p>
      <p className="tabular-nums mt-0.5 font-bold text-brand-600 dark:text-brand-300">
        {formatNumber(payload[0]?.value ?? 0)} req
      </p>
    </div>
  );
}

export function TrafficBarPanel({ series = [], delayMs = 390 }) {
  const { isDark } = useTheme();
  const values = series.map((item) => Number(item.requests) || 0);
  const maxVal = values.length ? Math.max(...values) : 0;
  const minVal = values.length ? Math.min(...values) : 0;
  const avgVal = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;

  const stats = [
    { label: 'Puncak', value: maxVal, ratio: 100 },
    { label: 'Rata-rata', value: avgVal, ratio: maxVal ? Math.round((avgVal / maxVal) * 100) : 0 },
    { label: 'Minimum', value: minVal, ratio: maxVal ? Math.round((minVal / maxVal) * 100) : 0 },
  ];

  return (
    <section
      className="animate-enter relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface-card p-6 text-ink shadow-[var(--shadow-card)] dark:text-white dark:shadow-[0_2px_6px_rgba(0,0,0,0.45),0_16px_36px_-16px_rgba(0,0,0,0.75)]"
      style={{ '--enter-delay': `${delayMs}ms` }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 85% 15%, rgba(124, 110, 240, 0.2) 0%, transparent 55%)'
            : 'radial-gradient(circle at 85% 15%, rgba(107, 92, 231, 0.1) 0%, transparent 55%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mb-4">
        <h2 className="text-[16px] font-bold tracking-[-0.015em] text-ink dark:text-white">
          Distribusi slot waktu
        </h2>
        <p className="mt-0.5 text-[12.5px] font-medium text-ink-muted dark:text-slate-400">
          Perbandingan volume pada {series.length} slot pemantauan
        </p>
      </div>

      <div className="relative z-10 h-[180px] w-full rounded-xl border border-line-subtle bg-surface-elevated px-3 pt-4 pb-2 dark:border-white/10 dark:bg-surface-well/90">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
            <XAxis
              dataKey="hour"
              tickLine={false}
              axisLine={false}
              interval={2}
              tick={{
                fill: 'var(--ink-muted)',
                fontSize: 11,
                fontWeight: 600,
              }}
            />
            <Tooltip
              cursor={{
                fill: isDark ? 'rgba(139,124,246,0.12)' : 'rgba(107,92,231,0.1)',
              }}
              content={<BarTooltip />}
            />
            <Bar
              dataKey="requests"
              radius={[4, 4, 2, 2]}
              maxBarSize={13}
              isAnimationActive
              animationDuration={800}
              animationEasing="ease-out"
            >
              {series.map((entry) => {
                const isPeak = Number(entry.requests) === maxVal && maxVal > 0;
                return (
                  <Cell
                    key={entry.hour}
                    fill={isPeak ? 'var(--chart-bar-peak)' : 'var(--chart-bar-muted)'}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="relative z-10 mt-5 grid grid-cols-3 gap-4 border-t border-line-subtle pt-4 dark:border-white/10">
        {stats.map((item, idx) => (
          <div key={item.label} className="min-w-0">
            <p className="text-[11.5px] font-semibold text-ink-muted dark:text-slate-400">
              {item.label}
            </p>
            <p className="tabular-nums mt-1 text-[20px] font-bold leading-none text-ink dark:text-white">
              {formatNumber(item.value)}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-[3px] bg-surface-muted dark:bg-white/14">
              <div
                className="animate-bar-x h-full rounded-[3px] bg-brand-600 dark:bg-[var(--chart-bar-peak)]"
                style={{
                  width: `${item.ratio}%`,
                  '--enter-delay': `${240 + idx * 65}ms`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
