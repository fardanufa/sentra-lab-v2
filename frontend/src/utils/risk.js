export const RISK_LEVELS = {
  kritis: {
    key: 'kritis',
    label: 'Kritis',
    range: '75–100',
    color: 'var(--risk-critical)',
    dotClass: 'bg-risk-critical',
    textClass: 'text-risk-critical',
    bgClass: 'bg-risk-critical-bg',
  },
  tinggi: {
    key: 'tinggi',
    label: 'Tinggi',
    range: '50–74,99',
    color: 'var(--risk-high)',
    dotClass: 'bg-risk-high',
    textClass: 'text-risk-high',
    bgClass: 'bg-risk-high-bg',
  },
  sedang: {
    key: 'sedang',
    label: 'Sedang',
    range: '25–49,99',
    color: 'var(--risk-medium)',
    dotClass: 'bg-risk-medium',
    textClass: 'text-risk-medium',
    bgClass: 'bg-risk-medium-bg',
  },
  rendah: {
    key: 'rendah',
    label: 'Rendah',
    range: '0–24,99',
    color: 'var(--risk-low)',
    dotClass: 'bg-risk-low',
    textClass: 'text-risk-low',
    bgClass: 'bg-risk-low-bg',
  },
};

export const RISK_ORDER = ['kritis', 'tinggi', 'sedang', 'rendah'];

export const CRITICALITY_LEVELS = {
  sangat_tinggi: { key: 'sangat_tinggi', label: 'Sangat Tinggi', weight: 1.0 },
  tinggi: { key: 'tinggi', label: 'Tinggi', weight: 0.75 },
  sedang: { key: 'sedang', label: 'Sedang', weight: 0.5 },
  rendah: { key: 'rendah', label: 'Rendah', weight: 0.25 },
};

export const CRITICALITY_ORDER = ['sangat_tinggi', 'tinggi', 'sedang', 'rendah'];

export function getRiskLevel(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return null;
  }
  const value = Number(score);
  if (value >= 75) return RISK_LEVELS.kritis;
  if (value >= 50) return RISK_LEVELS.tinggi;
  if (value >= 25) return RISK_LEVELS.sedang;
  return RISK_LEVELS.rendah;
}

/**
 * Formula rancangan SENTRA LAB:
 * R = 100 * (0.50 * V + 0.30 * K + 0.20 * U)
 */
export function calculateRiskScore({ v, k, u }) {
  if (u === null || u === undefined) return null;
  const raw = 100 * (0.5 * v + 0.3 * k + 0.2 * u);
  return Math.round(raw * 100) / 100;
}
