export function Input({
  id,
  type = 'text',
  className = '',
  hasError = false,
  ...rest
}) {
  const borderClass = hasError
    ? 'border-risk-critical focus:border-risk-critical focus:ring-risk-critical/20'
    : 'border-line-strong focus:border-brand-600 focus:ring-brand-500/20';

  return (
    <input
      id={id}
      type={type}
      className={`h-10 w-full rounded-lg border bg-surface-card px-3.5 text-sm text-ink shadow-[0_1px_2px_rgba(17,36,50,0.04)] placeholder:text-ink-muted transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-surface-muted ${borderClass} ${className}`}
      {...rest}
    />
  );
}
