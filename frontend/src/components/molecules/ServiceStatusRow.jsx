import { formatLatency } from '../../utils/format';
import { Icon } from '../atoms';

export function ServiceStatusRow({
  hostname,
  unitName,
  agentName,
  status,
  responseMs,
  maxLatencyMs = 40,
}) {
  const isOnline = status === 'online';
  const ratio =
    isOnline && typeof responseMs === 'number' && maxLatencyMs > 0
      ? Math.min(100, Math.max(10, Math.round((responseMs / maxLatencyMs) * 100)))
      : 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-surface-elevated sm:px-6 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_88px_104px_80px_120px]">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
            isOnline
              ? 'border-risk-low-border bg-risk-low-bg text-risk-low-ink'
              : 'border-risk-critical-border bg-risk-critical-bg text-risk-critical-ink'
          }`}
        >
          <Icon name="Server" size={15} strokeWidth={1.85} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">
            {hostname}
          </p>
          <p className="mt-0.5 truncate text-[12px] font-medium text-ink-muted md:hidden">
            {unitName} · {agentName}
          </p>
        </div>
      </div>

      <span className="hidden truncate text-[13px] font-medium text-ink-secondary md:block">
        {unitName}
      </span>

      <span className="hidden text-[12.5px] font-semibold text-ink-muted md:block">
        {agentName}
      </span>

      <div className="flex items-center justify-end md:justify-start">
        <span
          className={`inline-flex items-center gap-2 text-[12.5px] font-semibold leading-none whitespace-nowrap ${
            isOnline ? 'text-risk-low-ink' : 'text-risk-critical-ink'
          }`}
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isOnline ? 'bg-status-online' : 'bg-status-offline'
            }`}
            aria-hidden="true"
          />
          <span>{isOnline ? 'Online' : 'Offline'}</span>
        </span>
      </div>

      <span className="tabular-nums hidden text-right text-[13px] font-semibold text-ink md:block">
        {isOnline ? formatLatency(responseMs) : '—'}
      </span>

      <div className="hidden items-center md:flex">
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
          {isOnline && (
            <div
              className="h-full rounded-full bg-brand-600 transition-[width] duration-500 ease-out"
              style={{ width: `${ratio}%` }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
