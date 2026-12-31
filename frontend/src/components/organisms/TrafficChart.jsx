import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatNumber } from '../../utils/format';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const value = payload[0]?.value ?? 0;

  return (
    <div className="rounded-[10px] border border-line-strong bg-surface-card px-3.5 py-2.5 shadow-md">
      <p className="text-[11.5px] font-semibold text-ink-muted">Pukul {label}</p>
      <div className="mt-1.5 flex items-center gap-3 text-xs">
        <span className="flex items-center gap-1.5 font-medium text-ink-secondary">
          <span className="h-2 w-2 rounded-[2px] bg-brand-600" aria-hidden="true" />
          Trafik HTTP
        </span>
        <span className="tabular-nums font-bold text-ink">
          {formatNumber(value)} req
        </span>
      </div>
    </div>
  );
}

export function TrafficChart({ series = [], delayMs = 340 }) {
  const gradientId = useId();
  const totalRequests = series.reduce((sum, item) => sum + (Number(item.requests) || 0), 0);
  const peakPoint = series.reduce(
    (best, item) => (Number(item.requests) > Number(best?.requests ?? -1) ? item : best),
    null
  );

  return (
    <section
      className="surface-card surface-card-interactive animate-enter flex h-full flex-col p-6"
      style={{ '--enter-delay': `${delayMs}ms` }}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-bold tracking-[-0.015em] text-ink">
            Trafik HTTP per jam
          </h2>
          <p className="mt-1 text-[12.5px] font-medium text-ink-secondary">
            Total{' '}
            <span className="tabular-nums font-bold text-ink">
              {formatNumber(totalRequests)} req
            </span>
            {peakPoint ? (
              <>
                {' · '}puncak pukul{' '}
                <span className="font-bold text-brand-700 dark:text-brand-400">{peakPoint.hour}</span>
              </>
            ) : (
              ''
            )}
          </p>
        </div>
      </div>

      <div className="min-h-[272px] flex-1">
        <div className="h-[272px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 10, right: 10, left: -12, bottom: 2 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-stroke)" stopOpacity={0.26} />
                  <stop offset="100%" stopColor="var(--chart-stroke)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--line-subtle)" strokeDasharray="3 4" />
              <XAxis
                dataKey="hour"
                tickLine={false}
                axisLine={{ stroke: 'var(--line)' }}
                tick={{ fill: 'var(--ink-muted)', fontSize: 11, fontWeight: 600 }}
                interval="preserveStartEnd"
                dy={8}
              />
              <YAxis
                width={42}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--ink-muted)', fontSize: 11, fontWeight: 600 }}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ stroke: 'var(--chart-stroke)', strokeWidth: 1.5, strokeDasharray: '3 3' }}
                content={<CustomTooltip />}
              />
              <Area
                type="monotone"
                dataKey="requests"
                stroke="var(--chart-stroke)"
                strokeWidth={2.5}
                fill={`url(#${gradientId})`}
                activeDot={{ r: 5, fill: 'var(--chart-stroke)', stroke: 'white', strokeWidth: 2 }}
                isAnimationActive
                animationDuration={850}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
