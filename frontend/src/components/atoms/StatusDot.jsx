const PILL_COLORS = {
  teal: 'bg-[var(--badge-brand-bg)] text-[var(--badge-brand-ink)]',
  red: 'bg-[var(--badge-red-bg)] text-[var(--badge-red-ink)]',
  orange: 'bg-[var(--badge-orange-bg)] text-[var(--badge-orange-ink)]',
  yellow: 'bg-[var(--badge-yellow-bg)] text-[var(--badge-yellow-ink)]',
  green: 'bg-[var(--badge-green-bg)] text-[var(--badge-green-ink)]',
  amber: 'bg-[var(--badge-amber-bg)] text-[var(--badge-amber-ink)]',
  blue: 'bg-[var(--badge-blue-bg)] text-[var(--badge-blue-ink)]',
  neutral: 'bg-[var(--badge-neutral-bg)] text-[var(--badge-neutral-ink)]',
};

export function StatusDot({ tone = 'neutral', label, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 whitespace-nowrap text-xs font-semibold leading-none ${PILL_COLORS[tone] || PILL_COLORS.neutral} ${className}`}
    >
      <span>{label}</span>
    </span>
  );
}
