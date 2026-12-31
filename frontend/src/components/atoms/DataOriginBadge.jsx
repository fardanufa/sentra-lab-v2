import { DATA_ORIGIN_META } from '../../utils/constants';

const PILL_MAP = {
  teal: {
    pill: 'border border-brand-500/30 bg-brand-50/80 text-brand-700 dark:border-brand-400/30 dark:bg-brand-500/15 dark:text-brand-200',
    dot: 'bg-brand-600 dark:bg-brand-400',
  },
  amber: {
    pill: 'border border-line-strong bg-surface-elevated text-ink-secondary dark:border-white/15 dark:bg-white/6 dark:text-ink-secondary',
    dot: 'bg-ink-muted',
  },
  blue: {
    pill: 'border border-risk-medium-border bg-risk-medium-bg text-risk-medium-ink',
    dot: 'bg-risk-medium',
  },
};

export function DataOriginBadge({
  origin,
  showCode = false,
  surface = 'default',
  className = '',
}) {
  const meta = DATA_ORIGIN_META[origin];
  if (!meta) return null;

  const style = PILL_MAP[meta.tone] || {
    pill: 'border border-line-strong bg-surface-elevated text-ink-secondary',
    dot: 'bg-ink-muted',
  };

  let containerClass = style.pill;
  let dotClass = style.dot;

  if (surface === 'on-dark') {
    containerClass = 'border border-white/25 bg-white/15 text-white';
    dotClass = 'bg-white/85';
  } else if (surface === 'on-amber') {
    containerClass = 'bg-[var(--origin-on-amber-bg)] text-[var(--origin-on-amber-ink)]';
    dotClass = 'bg-current opacity-80';
  }

  return (
    <span
      title={meta.description}
      className={`inline-flex max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-sans text-[11px] font-semibold leading-none ${containerClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
      <span>{meta.label}</span>
      {showCode && (
        <span className="text-[11px] opacity-85">({meta.code})</span>
      )}
    </span>
  );
}
