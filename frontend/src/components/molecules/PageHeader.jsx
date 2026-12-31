import { Breadcrumb } from './Breadcrumb';

export function PageHeader({ title, description, actions }) {
  return (
    <div className="animate-enter space-y-2.5">
      <Breadcrumb />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
            {title}
          </h1>
          {description && (
            <p className="mt-0.5 text-[13px] font-medium text-ink-muted">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </div>
  );
}
