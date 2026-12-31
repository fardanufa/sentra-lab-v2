import { RISK_LEVELS } from '../../utils/risk';
import { Badge } from './Badge';

const RISK_TONE_MAP = {
  kritis: 'red',
  tinggi: 'orange',
  sedang: 'yellow',
  rendah: 'green',
};

export function RiskBadge({ level, className = '' }) {
  const meta = RISK_LEVELS[level];
  if (!meta) {
    return (
      <Badge tone="neutral" variant="plain" showDot className={className}>
        Belum tersedia
      </Badge>
    );
  }
  return (
    <Badge
      tone={RISK_TONE_MAP[level]}
      variant="solid"
      title={`Rentang skor: ${meta.range}`}
      className={className}
    >
      {meta.label}
    </Badge>
  );
}
