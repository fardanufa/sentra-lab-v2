import { useMemo, useState } from 'react';
import { SearchBar, ServiceStatusRow } from '../molecules';

export function ServiceStatusList({ items = [], delayMs = 430 }) {
  const [query, setQuery] = useState('');

  const maxLatencyMs = useMemo(() => {
    const vals = items
      .map((s) => s.response_ms)
      .filter((v) => typeof v === 'number' && !Number.isNaN(v));
    return vals.length ? Math.max(...vals, 30) : 40;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (service) =>
        service.hostname?.toLowerCase().includes(q) ||
        service.unit_name?.toLowerCase().includes(q) ||
        service.agent_name?.toLowerCase().includes(q) ||
        service.status?.toLowerCase().includes(q)
    );
  }, [items, query]);

  return (
    <section
      className="surface-card animate-enter overflow-hidden"
      style={{ '--enter-delay': `${delayMs}ms` }}
    >
      <div className="flex flex-col gap-4 border-b border-line px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-[16px] font-bold tracking-[-0.015em] text-ink">
              Status layanan target
            </h2>
          </div>
          <p className="mt-0.5 text-[12.5px] font-medium text-ink-muted">
            Health check berkala (interval 30 detik, timeout 5 detik)
          </p>
        </div>

        <SearchBar
          id="service-search"
          value={query}
          onChange={setQuery}
          placeholder="Filter layanan"
          className="w-full sm:w-64"
        />
      </div>

      {items.length === 0 ? (
        <p className="px-6 py-12 text-center text-sm font-medium text-ink-muted">
          Belum ada data status layanan yang tersedia.
        </p>
      ) : filteredItems.length === 0 ? (
        <p className="px-6 py-12 text-center text-sm font-medium text-ink-muted">
          Tidak ada layanan yang cocok dengan kata kunci &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <div>
          <div className="hidden items-center gap-4 border-b border-line-subtle bg-surface-elevated px-6 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted md:grid md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_88px_104px_80px_120px]">
            <span>Layanan</span>
            <span>Unit</span>
            <span>Node</span>
            <span>Status</span>
            <span className="text-right">Latensi</span>
            <span>Respons</span>
          </div>
          <div className="divide-y divide-line-subtle">
            {filteredItems.map((service) => (
              <ServiceStatusRow
                key={service.id}
                hostname={service.hostname}
                unitName={service.unit_name}
                agentName={service.agent_name}
                status={service.status}
                responseMs={service.response_ms}
                maxLatencyMs={maxLatencyMs}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
