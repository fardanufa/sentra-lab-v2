export function Spinner({ size = 'md', className = '' }) {
  const sizeClass = size === 'sm' ? 'h-4 w-4 border-2' : 'h-6 w-6 border-2';
  return (
    <span
      role="status"
      aria-label="Memuat"
      className={`inline-block animate-spin rounded-full border-line-strong border-t-brand-600 ${sizeClass} ${className}`}
    />
  );
}
