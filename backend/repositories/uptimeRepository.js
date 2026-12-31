const db = require('../utils/db');

function buildFilters(filters, user) {
  const clauses = [];
  const params = [];
  if (user.role !== 'admin') {
    params.push(user.unit_id);
    clauses.push(`a.unit_id = $${params.length}`);
  }
  if (filters.asset_id) {
    params.push(filters.asset_id);
    clauses.push(`uc.asset_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    clauses.push(`uc.status = $${params.length}`);
  }
  if (filters.from) {
    params.push(filters.from);
    clauses.push(`uc.checked_at >= $${params.length}`);
  }
  if (filters.to) {
    params.push(filters.to);
    clauses.push(`uc.checked_at <= $${params.length}`);
  }
  return {
    whereSql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

async function listChecks(filters, user) {
  const { whereSql, params } = buildFilters(filters, user);
  const offset = (filters.page - 1) * filters.limit;
  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM uptime_checks uc JOIN assets a ON a.id = uc.asset_id ${whereSql}`,
    params
  );
  const dataParams = [...params, filters.limit, offset];
  const dataResult = await db.query(
    `
      SELECT
        uc.id, uc.asset_id, a.hostname, a.name AS asset_name,
        uc.checked_at, uc.status, uc.response_ms, uc.http_status, uc.data_origin
      FROM uptime_checks uc
      JOIN assets a ON a.id = uc.asset_id
      ${whereSql}
      ORDER BY uc.checked_at DESC, uc.id DESC
      LIMIT $${dataParams.length - 1}
      OFFSET $${dataParams.length}
    `,
    dataParams
  );
  return { rows: dataResult.rows, total: countResult.rows[0].total };
}

async function latestByAsset(user) {
  const params = [];
  let where = '';
  if (user.role !== 'admin') {
    params.push(user.unit_id);
    where = `WHERE a.unit_id = $${params.length}`;
  }
  const result = await db.query(
    `
      SELECT DISTINCT ON (uc.asset_id)
        uc.id, uc.asset_id, a.hostname, a.name AS asset_name,
        un.name AS unit_name,
        (
          SELECT ag.vm_name
          FROM asset_agents aa
          JOIN agents ag ON ag.id = aa.agent_id
          WHERE aa.asset_id = a.id
          ORDER BY ag.id
          LIMIT 1
        ) AS agent_name,
        uc.checked_at, uc.status, uc.response_ms, uc.http_status, uc.data_origin
      FROM uptime_checks uc
      JOIN assets a ON a.id = uc.asset_id
      JOIN units un ON un.id = a.unit_id
      ${where}
      ORDER BY uc.asset_id, uc.checked_at DESC, uc.id DESC
    `,
    params
  );
  return result.rows;
}

async function insertCheck({ assetId, status, responseMs, httpStatus }, client = null) {
  const executor = client || db;
  const result = await executor.query(
    `
      INSERT INTO uptime_checks (asset_id, status, response_ms, http_status, data_origin)
      VALUES ($1, $2, $3, $4, 'OBSERVED_LAB')
      RETURNING id, asset_id, checked_at, status, response_ms, http_status
    `,
    [assetId, status, responseMs, httpStatus]
  );
  return result.rows[0];
}

module.exports = { listChecks, latestByAsset, insertCheck };
