import { useAuth } from '../../hooks/useAuth';
import { useDashboard } from '../../hooks/useDashboard';
import { NAV_ITEMS } from '../../utils/constants';
import { formatDateTime, formatNumber } from '../../utils/format';
import { Button, Icon, Spinner } from '../atoms';
import { ModuleShortcutCard, PageHeader, StatCard } from '../molecules';
import {
  AvailabilityGauge,
  HeroBanner,
  RiskDistribution,
  ServiceStatusList,
  TrafficBarPanel,
  TrafficChart,
} from '../organisms';

export function DashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useDashboard();

  const trafficSeries = data?.hourly_traffic?.series ?? [];
  const totalRequests = trafficSeries.reduce(
    (sum, item) => sum + (Number(item.requests) || 0),
    0
  );
  const peakRequests = trafficSeries.reduce(
    (max, item) => Math.max(max, Number(item.requests) || 0),
    0
  );
  const trafficValues = trafficSeries.map((item) => Number(item.requests) || 0);

  const servicesList = data?.services?.items ?? [];
  const onlineServicesCount = data?.kpis?.online_services?.value;
  const totalServicesCount = data?.kpis?.online_services?.total;
  const onlinePct =
    totalServicesCount > 0 && onlineServicesCount != null
      ? Math.round((onlineServicesCount / totalServicesCount) * 100)
      : null;

  const riskItems = data?.risk_distribution?.items ?? [];
  const criticalCount = Number(riskItems.find((r) => r.level === 'kritis')?.count ?? 0);
  const highCount = Number(riskItems.find((r) => r.level === 'tinggi')?.count ?? 0);
  const riskDelta =
    criticalCount > 0 || highCount > 0
      ? `${formatNumber(criticalCount)} kritis · ${formatNumber(highCount)} tinggi`
      : undefined;

  const moduleShortcuts = NAV_ITEMS.filter(
    (item) => item.key !== 'dashboard' && (!user?.role || item.roles.includes(user.role))
  ).slice(0, 6);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ringkasan Pemantauan"
        description={
          data?.updated_at
            ? `Ikhtisar aset digital, status layanan, dan risiko · Diperbarui ${formatDateTime(data.updated_at)}`
            : 'Ikhtisar aset digital, status layanan, dan distribusi risiko laboratorium.'
        }
        actions={
          <Button variant="secondary" size="sm" onClick={reload} disabled={loading}>
            <Icon name="RefreshCw" size={14} className={loading ? 'animate-spin' : ''} />
            Muat ulang
          </Button>
        }
      />

      {loading && !data && (
        <div className="surface-card flex items-center justify-center gap-3 py-24 text-sm font-medium text-ink-secondary">
          <Spinner />
          Memuat ringkasan aset dan status layanan...
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-risk-critical-border bg-risk-critical-bg p-5 text-sm font-medium text-risk-critical-ink sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2.5">
            <Icon name="AlertCircle" size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={reload}>
            Coba lagi
          </Button>
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total aset terdaftar"
              value={formatNumber(data.kpis?.total_assets?.value)}
              unit="aset"
              delta={
                servicesList.length > 0
                  ? `${formatNumber(servicesList.length)} target`
                  : undefined
              }
              icon="Globe"
              tone="indigo"
              chartType="line-dots"
              delayMs={40}
            />
            <StatCard
              label="Layanan target online"
              value={formatNumber(onlineServicesCount)}
              unit={
                totalServicesCount != null
                  ? `/ ${formatNumber(totalServicesCount)}`
                  : undefined
              }
              delta={onlinePct != null ? `${onlinePct}% aktif` : undefined}
              icon="Server"
              tone="blue"
              chartType="smooth-dots"
              delayMs={90}
            />
            <StatCard
              label="Total permintaan HTTP"
              value={formatNumber(totalRequests)}
              unit="req"
              delta={peakRequests > 0 ? `puncak ${formatNumber(peakRequests)}` : undefined}
              icon="Activity"
              tone="slate"
              chartType="area"
              series={trafficValues}
              delayMs={140}
            />
            <StatCard
              label="Risiko tinggi / kritis"
              value={formatNumber(data.kpis?.high_or_critical_risk?.value)}
              unit="aset"
              delta={riskDelta}
              icon="ShieldAlert"
              tone="navy"
              chartType="bars"
              delayMs={190}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {moduleShortcuts.map((item) => (
              <ModuleShortcutCard
                key={item.key}
                to={item.path}
                icon={item.icon}
                title={item.label}
                description={item.description}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-7">
            <div className="lg:col-span-4">
              <TrafficChart
                series={trafficSeries}
                origin={data.hourly_traffic?.data_origin}
                delayMs={240}
              />
            </div>

            <div className="lg:col-span-3">
              <TrafficBarPanel series={trafficSeries} delayMs={290} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-12">
            <div className="md:col-span-2 xl:col-span-5">
              <HeroBanner userName={user?.name} data={data} delayMs={320} />
            </div>

            <div className="xl:col-span-3">
              <AvailabilityGauge
                services={data.services?.items}
                origin={data.services?.data_origin}
                delayMs={360}
              />
            </div>

            <div className="xl:col-span-4">
              <RiskDistribution
                items={data.risk_distribution?.items}
                origin={data.risk_distribution?.data_origin}
                delayMs={400}
              />
            </div>
          </div>

          <ServiceStatusList
            items={data.services?.items}
            origin={data.services?.data_origin}
            delayMs={440}
          />
        </>
      )}
    </div>
  );
}
