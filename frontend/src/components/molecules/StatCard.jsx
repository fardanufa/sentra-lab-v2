import { Icon } from '../atoms';

const TONE_MAP = {
  indigo: {
    bg: 'var(--stat-indigo-bg)',
    border: 'var(--stat-indigo-border)',
  },
  blue: {
    bg: 'var(--stat-blue-bg)',
    border: 'var(--stat-blue-border)',
  },
  slate: {
    bg: 'var(--stat-slate-bg)',
    border: 'var(--stat-slate-border)',
  },
  navy: {
    bg: 'var(--stat-navy-bg)',
    border: 'var(--stat-navy-border)',
  },
};

const TONE_ALIAS = {
  teal: 'blue',
  amber: 'slate',
  coral: 'navy',
  critical: 'navy',
};

function buildCoords(values, width, height, padX, padTop, padBottom) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  return values.map((val, idx) => {
    const x = padX + (idx / (values.length - 1)) * usableW;
    const y = padTop + (1 - (val - min) / span) * usableH;
    return { x, y };
  });
}

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return path;
}

function TelemetrySparkline({ chartType, series, bgColor }) {
  if (!Array.isArray(series) || series.length < 2) return null;

  if (chartType === 'bars') {
    const width = 260;
    const height = 52;
    const max = Math.max(...series, 1);
    const gap = 5;
    const barW = (width - gap * (series.length - 1)) / series.length;

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="block h-13 w-full"
        aria-hidden="true"
      >
        {series.map((val, idx) => {
          const ratio = Math.max(0.18, val / max);
          const barH = Math.round(ratio * (height - 8));
          const x = idx * (barW + gap);
          const y = height - barH;
          const isPeak = val >= max * 0.85;
          return (
            <rect
              key={idx}
              x={x}
              y={y}
              width={barW}
              height={barH}
              rx={2}
              fill={isPeak ? 'rgba(255, 255, 255, 0.78)' : 'rgba(255, 255, 255, 0.28)'}
            />
          );
        })}
      </svg>
    );
  }

  if (chartType === 'area') {
    const width = 260;
    const height = 54;
    const points = buildCoords(series, width, height, 0, 10, 6);
    const linePath = buildSmoothPath(points);
    const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="block h-14 w-full"
        aria-hidden="true"
      >
        <path d={areaPath} fill="rgba(255, 255, 255, 0.22)" />
        <path
          d={linePath}
          fill="none"
          stroke="rgba(255, 255, 255, 0.88)"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  const width = 280;
  const height = 52;
  const points = buildCoords(series, width, height, 10, 10, 10);
  const path =
    chartType === 'smooth-dots'
      ? buildSmoothPath(points)
      : points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      className="block h-13 w-full"
      aria-hidden="true"
    >
      <path
        d={path}
        fill="none"
        stroke="rgba(255, 255, 255, 0.85)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {points.map((pt, idx) => (
        <circle
          key={idx}
          cx={pt.x}
          cy={pt.y}
          r="3.2"
          fill={bgColor}
          stroke="white"
          strokeWidth="1.75"
        />
      ))}
    </svg>
  );
}

export function StatCard({
  label,
  value,
  unit,
  delta,
  tone = 'indigo',
  icon = 'Globe',
  hint,
  chartType = 'line-dots',
  series,
  delayMs = 0,
}) {
  const resolvedTone = TONE_ALIAS[tone] || tone;
  const palette = TONE_MAP[resolvedTone] || TONE_MAP.indigo;
  const hasSparkline = Array.isArray(series) && series.length >= 2;
  const hasFullBleedSparkline = chartType === 'area' || chartType === 'bars';

  return (
    <article
      className="animate-enter relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]"
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
        '--enter-delay': `${delayMs}ms`,
      }}
    >
      <div className={`relative z-10 px-5 pt-5 ${hasSparkline ? 'pb-2' : 'pb-5'}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold leading-snug text-white/90">
              {label}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="tabular-nums text-[30px] font-bold leading-none tracking-[-0.03em] text-white">
                {value}
              </span>
              {unit && (
                <span className="text-[13px] font-semibold text-white/90">
                  {unit}
                </span>
              )}
            </div>
            {delta && (
              <span className="mt-2.5 inline-flex items-center rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-semibold leading-tight text-white">
                {delta}
              </span>
            )}
          </div>

          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/16 text-white">
            <Icon name={icon} size={18} strokeWidth={2} />
          </span>
        </div>

        {hint && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-white/90">
              {hint}
            </span>
          </div>
        )}
      </div>

      {hasSparkline && (
        <div className={`relative z-10 mt-2 ${hasFullBleedSparkline ? 'px-0 pt-1' : 'px-3 pb-2'}`}>
          <TelemetrySparkline chartType={chartType} series={series} bgColor={palette.bg} />
        </div>
      )}
    </article>
  );
}
