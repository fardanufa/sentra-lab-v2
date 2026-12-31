import { Link } from 'react-router-dom';
import { Icon } from '../atoms';

export function ModuleShortcutCard({ to, icon, title, description }) {
  return (
    <Link
      to={to}
      className="surface-card surface-card-interactive group flex h-full flex-col items-center gap-2 rounded-xl px-4 py-4 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60"
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface-elevated text-brand-700 transition-transform duration-150 group-hover:scale-105 group-hover:border-brand-500/35 group-hover:bg-brand-50 dark:text-brand-400 dark:group-hover:bg-brand-500/20">
        <Icon name={icon} size={17} strokeWidth={1.85} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[12.5px] font-bold leading-snug text-ink">{title}</p>
        <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-ink-muted">{description}</p>
      </div>
    </Link>
  );
}
