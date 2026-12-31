const db = require('../utils/db');

const SELECT_SQL = `
  SELECT
    o.id, o.asset_id, a.name AS asset_name, a.hostname, a.unit_id,
    ru_unit.name AS unit_name,
    o.requester_id, ru.name AS requester_name, o.action, o.reason, o.status,
    o.reviewer_id, rv.name AS reviewer_name, o.review_note,
    o.data_origin, o.created_at, o.reviewed_at
  FROM ownership_requests o
  JOIN assets a ON a.id = o.asset_id
  LEFT JOIN users ru ON ru.id = o.requester_id
  LEFT JOIN units ru_unit ON ru_unit.id = ru.unit_id
  LEFT JOIN users rv ON rv.id = o.reviewer_id
`;

function buildFilters(filters, user) {
  const clauses = [];
  const params = [];
  if (user.role !== 'admin') {
    params.push(user.unit_id);
    clauses.push(`a.unit_id = $${params.length}`);
  }
  if (filters.asset_id) {
    params.push(filters.asset_id);
    clauses.push(`o.asset_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    clauses.push(`o.status = $${params.length}`);
  }
  return { whereSql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
}

async function list(filters, user) {
  const { whereSql, params } = buildFilters(filters, user);
  const offset = (filters.page - 1) * filters.limit;
  const count = await db.query(
    `SELECT COUNT(*)::int AS total FROM ownership_requests o JOIN assets a ON a.id = o.asset_id ${whereSql}`,
    params
  );
  const dataParams = [...params, filters.limit, offset];
  const data = await db.query(
    `${SELECT_SQL} ${whereSql} ORDER BY o.created_at DESC, o.id DESC LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );
  return { rows: data.rows, total: count.rows[0].total };
}

async function findById(id, client = null) {
  const executor = client || db;
  const result = await executor.query(`${SELECT_SQL} WHERE o.id = $1 LIMIT 1`, [id]);
  return result.rows[0] || null;
}

async function create(data, client) {
  const result = await client.query(
    `
      INSERT INTO ownership_requests (asset_id, requester_id, action, reason, data_origin)
      VALUES ($1, $2, $3, $4, 'SYNTHETIC')
      RETURNING id
    `,
    [data.asset_id, data.requester_id, data.action, data.reason]
  );
  return findById(result.rows[0].id, client);
}

async function review(id, { status, reviewerId, reviewNote }, client) {
  await client.query(
    `
      UPDATE ownership_requests
      SET status = $1, reviewer_id = $2, review_note = $3, reviewed_at = now()
      WHERE id = $4
    `,
    [status, reviewerId, reviewNote, id]
  );
  return findById(id, client);
}

module.exports = { list, findById, create, review };
