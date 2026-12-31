const db = require('../utils/db');

const CRITICALITY_WEIGHT = {
  rendah: 0.25,
  sedang: 0.5,
  tinggi: 0.75,
  sangat_tinggi: 1,
};

function classify(score) {
  if (score === null || score === undefined) return null;
  if (score < 25) return 'rendah';
  if (score < 50) return 'sedang';
  if (score < 75) return 'tinggi';
  return 'kritis';
}

function computeRisk({ criticality, maxVulnScore, failedChecks, totalChecks }) {
  if (!totalChecks) {
    return {
      v_value: maxVulnScore === null ? 0 : Number((maxVulnScore / 10).toFixed(3)),
      k_value: CRITICALITY_WEIGHT[criticality],
      u_value: null,
      risk_score: null,
      risk_level: null,
    };
  }
  const v = maxVulnScore === null ? 0 : maxVulnScore / 10;
  const k = CRITICALITY_WEIGHT[criticality];
  const u = failedChecks / totalChecks;
  const score = Math.round(100 * (0.5 * v + 0.3 * k + 0.2 * u) * 100) / 100;
  return {
    v_value: Number(v.toFixed(3)),
    k_value: Number(k.toFixed(3)),
    u_value: Number(u.toFixed(3)),
    risk_score: score,
    risk_level: classify(score),
  };
}

async function loadRiskInputs(client = null) {
  const executor = client || db;
  const result = await executor.query(`
    SELECT
      a.id AS asset_id,
      a.name AS asset_name,
      a.hostname,
      a.unit_id,
      a.criticality,
      (
        SELECT MAX(v.score)
        FROM vulnerabilities v
        WHERE v.asset_id = a.id AND v.status = 'terbuka'
      ) AS max_vuln_score,
      (
        SELECT COUNT(*)
        FROM uptime_checks uc
        WHERE uc.asset_id = a.id
          AND uc.checked_at >= now() - interval '24 hours'
      )::int AS total_checks,
      (
        SELECT COUNT(*)
        FROM uptime_checks uc
        WHERE uc.asset_id = a.id
          AND uc.status = 'offline'
          AND uc.checked_at >= now() - interval '24 hours'
      )::int AS failed_checks
    FROM assets a
    ORDER BY a.id ASC
  `);
  return result.rows;
}

async function recomputeAll() {
  return db.withTransaction(async (client) => {
    const inputs = await loadRiskInputs(client);
    const saved = [];
    for (const input of inputs) {
      const computed = computeRisk({
        criticality: input.criticality,
        maxVulnScore: input.max_vuln_score === null ? null : Number(input.max_vuln_score),
        failedChecks: input.failed_checks,
        totalChecks: input.total_checks,
      });
      const inserted = await client.query(
        `
          INSERT INTO risk_assessments
            (asset_id, risk_score, risk_level, v_value, k_value, u_value, formula_version, data_origin)
          VALUES ($1, $2, $3, $4, $5, $6, 'v1', 'DERIVED_LAB')
          RETURNING id, asset_id, scored_at, risk_score, risk_level, v_value, k_value, u_value, formula_version, data_origin
        `,
        [
          input.asset_id,
          computed.risk_score,
          computed.risk_level,
          computed.v_value,
          computed.k_value,
          computed.u_value,
        ]
      );
      saved.push({ ...inserted.rows[0], asset_name: input.asset_name, hostname: input.hostname });
    }
    return saved;
  });
}

async function listLatestRisks(filters, user) {
  const clauses = [];
  const params = [];
  if (user.role !== 'admin') {
    params.push(user.unit_id);
    clauses.push(`a.unit_id = $${params.length}`);
  }
  if (filters.asset_id) {
    params.push(filters.asset_id);
    clauses.push(`r.asset_id = $${params.length}`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const result = await db.query(
    `
      SELECT DISTINCT ON (r.asset_id)
        r.id, r.asset_id, a.name, a.name AS asset_name, a.hostname, a.unit_id,
        un.name AS unit_name,
        a.criticality, r.scored_at, r.risk_score, r.risk_level,
        r.v_value, r.k_value, r.u_value, r.formula_version, r.data_origin
      FROM risk_assessments r
      JOIN assets a ON a.id = r.asset_id
      JOIN units un ON un.id = a.unit_id
      ${where}
      ORDER BY r.asset_id, r.scored_at DESC, r.id DESC
    `,
    params
  );
  return result.rows;
}

module.exports = { CRITICALITY_WEIGHT, classify, computeRisk, recomputeAll, listLatestRisks };
