const VARIANT_CLASSES = {
  primary:
    'bg-brand-600 text-white hover:bg-brand-700 border border-brand-600 focus-visible:ring-brand-500/40',
  navy:
    'bg-navy-900 text-white hover:bg-navy-800 border border-navy-900 focus-visible:ring-navy-700/40',
  secondary:
    'bg-surface-card text-ink border border-line-strong hover:bg-surface-elevated focus-visible:ring-brand-500/35',
  ghost:
    'bg-transparent text-ink-secondary hover:bg-surface-muted hover:text-ink border border-transparent focus-visible:ring-brand-500/35',
  danger:
    'bg-risk-critical text-white hover:opacity-90 border border-risk-critical focus-visible:ring-risk-critical/40',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-[13px] gap-2',
};

export function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-medium leading-none whitespace-nowrap shadow-[0_1px_2px_rgba(17,36,50,0.04)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
