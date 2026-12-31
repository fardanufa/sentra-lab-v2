import { useId } from 'react';
import { formatLatency } from '../../utils/format';
import { Icon } from '../atoms';

const RADIUS = 68;
const ARC_LENGTH = Math.PI * RADIUS;

export function AvailabilityGauge({ services = [], delayMs = 250 }) {
  const gradientId = useId();
  const total = services.length;
  const onlineList = services.filter((s) => s.status === 'online');
  const onlineCount = onlineList.length;
  const ratio = total > 0 ? onlineCount / total : 0;
  const percent = Math.round(ratio * 100);
  const targetOffset = ARC_LENGTH * (1 - ratio);

  const latencyValues = onlineList
    .map((s) => s.response_ms)
    .filter((v) => typeof v === 'number' && !Number.isNaN(v));
  const avgLatency =
    latencyValues.length > 0
      ? latencyValues.reduce((sum, v) => sum + v, 0) / latencyValues.length
      : null;

  return (
    <section
      className="surface-card surface-card-interactive animate-enter flex h-full flex-col justify-between p-6"
      style={{ '--enter-delay': `${delayMs}ms` }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[16px] font-bold tracking-[-0.015em] text-ink">
            Ketersediaan layanan
          </h2>
          <p className="mt-0.5 text-[12.5px] font-medium text-ink-muted">Dari health check aktif</p>
        </div>
      </div>

      <div className="relative mx-auto mt-3 flex w-full max-w-[220px] flex-col items-center">
        <svg
          viewBox="0 0 180 108"
          className="block h-auto w-full"
          role="img"
          aria-label={`Ketersediaan layanan ${percent} persen (${onlineCount} dari ${total} online)`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--chart-stroke)" />
              <stop offset="100%" stopColor="var(--chart-accent-light)" />
            </linearGradient>
          </defs>
          <path
            d={`M ${90 - RADIUS} 92 A ${RADIUS} ${RADIUS} 0 0 1 ${90 + RADIUS} 92`}
            fill="none"
            stroke="var(--line)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d={`M ${90 - RADIUS} 92 A ${RADIUS} ${RADIUS} 0 0 1 ${90 + RADIUS} 92`}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={ARC_LENGTH}
            className="animate-arc-draw"
            style={{
              '--sentra-dash-len': ARC_LENGTH,
              '--sentra-dash-target': targetOffset,
            }}
          />
        </svg>

        <span
          className="absolute top-[41%] inline-flex h-9 w-9 items-center justify-center rounded-full border border-risk-low-border bg-risk-low-bg text-risk-low-ink"
          aria-hidden="true"
        >
          <Icon name="CheckCircle2" size={18} strokeWidth={2} />
        </span>

        <div className="-mt-1 w-full rounded-xl border border-risk-low-border bg-risk-low-bg/75 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-risk-low-ink">0%</span>
            <span className="tabular-nums text-[26px] font-bold leading-none tracking-[-0.03em] text-ink">
              {percent}%
            </span>
            <span className="text-[11px] font-semibold text-risk-low-ink">100%</span>
          </div>
          <p className="mt-1.5 text-center text-[12px] font-semibold text-risk-low-ink">
            {onlineCount}/{total} online · {avgLatency !== null ? `~${formatLatency(avgLatency)}` : '—'}
          </p>
        </div>
      </div>
    </section>
  );
}
