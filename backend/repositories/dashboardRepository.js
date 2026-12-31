const db = require('../utils/db');

function scope(user) {
  if (user.role === 'admin') return { where: '', params: [] };
  return { where: 'WHERE a.unit_id = $1', params: [user.unit_id] };
}

async function loadSummary(user) {
  const { where, params } = scope(user);

  const totals = await db.query(
    `SELECT COUNT(*)::int AS total FROM assets a ${where}`,
    params
  );

  const services = await db.query(
    `
      SELECT DISTINCT ON (uc.asset_id)
        uc.asset_id AS id,
        a.hostname,
        un.name AS unit_name,
        (
          SELECT ag.vm_name
          FROM asset_agents aa
          JOIN agents ag ON ag.id = aa.agent_id
          WHERE aa.asset_id = a.id
          ORDER BY ag.id
          LIMIT 1
        ) AS agent_name,
        uc.status,
        uc.response_ms
      FROM uptime_checks uc
      JOIN assets a ON a.id = uc.asset_id
      JOIN units un ON un.id = a.unit_id
      ${where}
      ORDER BY uc.asset_id, uc.checked_at DESC, uc.id DESC
    `,
    params
  );

  const risks = await db.query(
    `
      SELECT DISTINCT ON (r.asset_id)
        r.asset_id, r.risk_level
      FROM risk_assessments r
      JOIN assets a ON a.id = r.asset_id
      ${where}
      ORDER BY r.asset_id, r.scored_at DESC, r.id DESC
    `,
    params
  );

  const trafficWhere = where
    ? `${where} AND le.event_at >= now() - interval '24 hours'`
    : `WHERE le.event_at >= now() - interval '24 hours'`;
  const traffic = await db.query(
    `
      SELECT
        to_char(date_trunc('hour', le.event_at), 'HH24:00') AS hour,
        COUNT(*)::int AS requests
      FROM log_events le
      JOIN assets a ON a.id = le.asset_id
      ${trafficWhere}
      GROUP BY date_trunc('hour', le.event_at)
      ORDER BY date_trunc('hour', le.event_at) ASC
    `,
    params
  );

  return {
    totalAssets: totals.rows[0].total,
    services: services.rows,
    risks: risks.rows,
    traffic: traffic.rows,
  };
}

module.exports = { loadSummary };
