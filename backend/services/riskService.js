const riskRepository = require('../repositories/riskRepository');

function numberOrNull(value) {
  return value === null || value === undefined ? null : Number(value);
}

function normalizeRisk(row) {
  return {
    ...row,
    unit_id: Number(row.unit_id),
    risk_score: numberOrNull(row.risk_score),
    v_value: numberOrNull(row.v_value),
    k_value: numberOrNull(row.k_value),
    u_value: numberOrNull(row.u_value),
  };
}

async function listRisks({ user, filters }) {
  const rows = (await riskRepository.listLatestRisks(filters, user)).map(normalizeRisk);
  const distribution = { rendah: 0, sedang: 0, tinggi: 0, kritis: 0, belum_tersedia: 0 };
  for (const row of rows) {
    if (!row.risk_level) distribution.belum_tersedia += 1;
    else distribution[row.risk_level] += 1;
  }
  return { data: rows, distribution };
}

async function recomputeRisks() {
  return { data: await riskRepository.recomputeAll() };
}

module.exports = { normalizeRisk, listRisks, recomputeRisks };
