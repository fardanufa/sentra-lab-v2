const dashboardRepository = require('../repositories/dashboardRepository');

const LEVELS = ['kritis', 'tinggi', 'sedang', 'rendah'];

async function getDashboardSummary(user) {
  const summary = await dashboardRepository.loadSummary(user);
  const onlineCount = summary.services.filter((row) => row.status === 'online').length;
  const highOrCritical = summary.risks.filter(
    (row) => row.risk_level === 'kritis' || row.risk_level === 'tinggi'
  ).length;
  const distribution = new Map(LEVELS.map((level) => [level, 0]));
  for (const row of summary.risks) {
    if (distribution.has(row.risk_level)) {
      distribution.set(row.risk_level, distribution.get(row.risk_level) + 1);
    }
  }

  return {
    data_origin: 'DERIVED_LAB',
    updated_at: new Date().toISOString(),
    kpis: {
      total_assets: { value: summary.totalAssets, data_origin: 'SYNTHETIC' },
      online_services: {
        value: onlineCount,
        total: summary.services.length,
        data_origin: 'OBSERVED_LAB',
      },
      high_or_critical_risk: {
        value: highOrCritical,
        data_origin: 'DERIVED_LAB',
      },
    },
    hourly_traffic: { data_origin: 'OBSERVED_LAB', series: summary.traffic },
    risk_distribution: {
      data_origin: 'DERIVED_LAB',
      items: LEVELS.map((level) => ({ level, count: distribution.get(level) })),
    },
    services: { data_origin: 'OBSERVED_LAB', items: summary.services },
  };
}

module.exports = { getDashboardSummary };
