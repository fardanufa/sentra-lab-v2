const db = require('../utils/db');

function buildLogFilters(filters, user) {
  const clauses = [];
  const params = [];

  if (user.role !== 'admin') {
    params.push(user.unit_id);
    clauses.push(`a.unit_id = $${params.length}`);
  }
  if (filters.asset_id) {
    params.push(filters.asset_id);
    clauses.push(`le.asset_id = $${params.length}`);
  }
  if (filters.agent_id) {
    params.push(filters.agent_id);
    clauses.push(`le.agent_id = $${params.length}`);
  }
  if (filters.source) {
    params.push(filters.source);
    clauses.push(`le.source = $${params.length}`);
  }
  if (filters.test_id) {
    params.push(filters.test_id);
    clauses.push(`le.payload->>'test_id' = $${params.length}`);
  }
  if (filters.status !== undefined) {
    params.push(filters.status);
    clauses.push(`(le.payload->>'status')::int = $${params.length}`);
  }
  if (filters.from) {
    params.push(filters.from);
    clauses.push(`le.event_at >= $${params.length}`);
  }
  if (filters.to) {
    params.push(filters.to);
    clauses.push(`le.event_at <= $${params.length}`);
  }

  return {
    whereSql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

async function listLogs(filters, user) {
  const { whereSql, params } = buildLogFilters(filters, user);
  const offset = (filters.page - 1) * filters.limit;

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM log_events le JOIN assets a ON a.id = le.asset_id ${whereSql}`,
    params
  );

  const dataParams = [...params, filters.limit, offset];
  const dataResult = await db.query(
    `
      SELECT
        le.id,
        le.event_id,
        le.asset_id,
        a.hostname AS asset_hostname,
        le.agent_id,
        le.event_at,
        le.received_at,
        le.source,
        le.payload,
        le.data_origin
      FROM log_events le
      JOIN assets a ON a.id = le.asset_id
      ${whereSql}
      ORDER BY le.event_at DESC, le.id DESC
      LIMIT $${dataParams.length - 1}
      OFFSET $${dataParams.length}
    `,
    dataParams
  );

  return { rows: dataResult.rows, total: countResult.rows[0].total };
}

async function findMappedAsset(agentId, hostname, client = null) {
  const executor = client || db;
  const result = await executor.query(
    `
      SELECT a.id, a.hostname
      FROM assets a
      JOIN asset_agents aa ON aa.asset_id = a.id
      WHERE aa.agent_id = $1 AND a.hostname = $2
      LIMIT 1
    `,
    [agentId, hostname]
  );
  return result.rows[0] || null;
}

module.exports = { listLogs, findMappedAsset };
