const db = require('../utils/db');

const ASSET_SELECT_SQL = `
  SELECT
    a.id,
    a.unit_id,
    un.code AS unit_code,
    un.name AS unit_name,
    a.pic_user_id,
    u.name AS pic_name,
    u.email AS pic_email,
    a.name,
    a.hostname,
    HOST(a.ip) AS ip,
    a.endpoint,
    a.criticality,
    a.data_origin,
    a.created_at,
    a.updated_at
  FROM assets a
  JOIN units un ON un.id = a.unit_id
  LEFT JOIN users u ON u.id = a.pic_user_id
`;

const ALLOWED_UPDATE_COLUMNS = [
  'unit_id',
  'pic_user_id',
  'name',
  'hostname',
  'ip',
  'endpoint',
  'criticality',
  'data_origin',
];

function buildAssetFilters(filters) {
  const clauses = [];
  const params = [];

  if (filters.unit_id !== undefined) {
    params.push(filters.unit_id);
    clauses.push(`a.unit_id = $${params.length}`);
  }
  if (filters.criticality) {
    params.push(filters.criticality);
    clauses.push(`a.criticality = $${params.length}`);
  }
  if (filters.search) {
    params.push(`%${filters.search}%`);
    clauses.push(
      `(a.id ILIKE $${params.length} OR a.name ILIKE $${params.length} OR a.hostname ILIKE $${params.length})`
    );
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

async function listAssets(filters) {
  const { whereSql, params } = buildAssetFilters(filters);
  const offset = (filters.page - 1) * filters.limit;

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM assets a ${whereSql}`,
    params
  );

  const dataParams = [...params, filters.limit, offset];
  const dataResult = await db.query(
    `
      ${ASSET_SELECT_SQL}
      ${whereSql}
      ORDER BY a.id ASC
      LIMIT $${dataParams.length - 1}
      OFFSET $${dataParams.length}
    `,
    dataParams
  );

  return {
    rows: dataResult.rows,
    total: countResult.rows[0].total,
  };
}

async function findById(id, client = null) {
  const executor = client || db;
  const result = await executor.query(
    `${ASSET_SELECT_SQL} WHERE a.id = $1 LIMIT 1`,
    [id]
  );
  return result.rows[0] || null;
}

async function generateNextId(client) {
  await client.query('SELECT pg_advisory_xact_lock(73001)');
  const result = await client.query(`
    SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM '^AST-([0-9]+)$') AS INTEGER)), 0) + 1 AS next_num
    FROM assets
  `);
  const nextNum = String(result.rows[0].next_num).padStart(3, '0');
  return `AST-${nextNum}`;
}

async function createAsset(data, client) {
  const result = await client.query(
    `
      INSERT INTO assets (id, unit_id, pic_user_id, name, hostname, ip, endpoint, criticality, data_origin)
      VALUES ($1, $2, $3, $4, $5, $6::inet, $7, $8, $9)
      RETURNING id
    `,
    [
      data.id,
      data.unit_id,
      data.pic_user_id,
      data.name,
      data.hostname,
      data.ip,
      data.endpoint,
      data.criticality,
      data.data_origin,
    ]
  );
  return findById(result.rows[0].id, client);
}

async function updateAsset(id, updates, client) {
  const sets = [];
  const params = [];

  for (const col of ALLOWED_UPDATE_COLUMNS) {
    if (Object.prototype.hasOwnProperty.call(updates, col)) {
      params.push(updates[col]);
      const cast = col === 'ip' ? '::inet' : '';
      sets.push(`${col} = $${params.length}${cast}`);
    }
  }

  sets.push('updated_at = now()');
  params.push(id);

  await client.query(
    `UPDATE assets SET ${sets.join(', ')} WHERE id = $${params.length}`,
    params
  );
  return findById(id, client);
}

async function deleteAsset(id, client) {
  const result = await client.query(
    'DELETE FROM assets WHERE id = $1 RETURNING id',
    [id]
  );
  return result.rows[0] || null;
}

module.exports = {
  listAssets,
  findById,
  generateNextId,
  createAsset,
  updateAsset,
  deleteAsset,
};
