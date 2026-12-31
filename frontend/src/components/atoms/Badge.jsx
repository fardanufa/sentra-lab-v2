const SOLID_TONE_CLASSES = {
  neutral: 'bg-[var(--badge-neutral-bg)] text-[var(--badge-neutral-ink)]',
  navy: 'bg-[var(--badge-navy-bg)] text-[var(--badge-navy-ink)]',
  teal: 'bg-[var(--badge-brand-bg)] text-[var(--badge-brand-ink)]',
  amber: 'bg-[var(--badge-amber-bg)] text-[var(--badge-amber-ink)]',
  orange: 'bg-[var(--badge-orange-bg)] text-[var(--badge-orange-ink)]',
  yellow: 'bg-[var(--badge-yellow-bg)] text-[var(--badge-yellow-ink)]',
  green: 'bg-[var(--badge-green-bg)] text-[var(--badge-green-ink)]',
  blue: 'bg-[var(--badge-blue-bg)] text-[var(--badge-blue-ink)]',
  cyan: 'bg-[var(--badge-cyan-bg)] text-[var(--badge-cyan-ink)]',
  purple: 'bg-[var(--badge-purple-bg)] text-[var(--badge-purple-ink)]',
  red: 'bg-[var(--badge-red-bg)] text-[var(--badge-red-ink)]',
};

const PLAIN_TONE_CLASSES = {
  neutral: 'text-ink-secondary',
  navy: 'text-ink dark:text-brand-200',
  teal: 'text-risk-low-ink',
  amber: 'text-risk-high-ink',
  orange: 'text-risk-high-ink',
  yellow: 'text-risk-medium-ink',
  green: 'text-risk-low-ink',
  blue: 'text-brand-700 dark:text-brand-300',
  cyan: 'text-cyan-700 dark:text-cyan-300',
  purple: 'text-brand-700 dark:text-brand-300',
  red: 'text-risk-critical-ink',
};

const DOT_TONE_CLASSES = {
  neutral: 'bg-current opacity-85',
  navy: 'bg-current opacity-85',
  teal: 'bg-current opacity-90',
  amber: 'bg-current opacity-90',
  orange: 'bg-current opacity-90',
  yellow: 'bg-current opacity-90',
  green: 'bg-current opacity-90',
  blue: 'bg-current opacity-90',
  cyan: 'bg-current opacity-90',
  purple: 'bg-current opacity-90',
  red: 'bg-current opacity-90',
};

export function Badge({
  children,
  tone = 'neutral',
  variant = 'solid',
  showDot = false,
  className = '',
  title,
}) {
  let toneClass;
  if (variant === 'plain') {
    toneClass = `bg-transparent px-0 py-0 ${PLAIN_TONE_CLASSES[tone] || PLAIN_TONE_CLASSES.neutral}`;
  } else if (variant === 'outline') {
    toneClass =
      'rounded-full border border-line-strong bg-surface-card px-2.5 py-1 text-ink-secondary';
  } else {
    toneClass = `rounded-full px-2.5 py-1 ${SOLID_TONE_CLASSES[tone] || SOLID_TONE_CLASSES.neutral}`;
  }

  return (
    <span
      title={title}
      className={`inline-flex max-w-full shrink-0 items-center gap-1.5 font-sans text-xs font-semibold leading-none whitespace-nowrap ${toneClass} ${className}`}
    >
      {showDot && (
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_TONE_CLASSES[tone] || DOT_TONE_CLASSES.neutral}`}
          aria-hidden="true"
        />
      )}
      <span className="truncate">{children}</span>
    </span>
  );
}
