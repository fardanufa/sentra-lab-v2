const db = require('../utils/db');

async function insertAudit({ actorId = null, action, entity, entityId = null, detail = {} }, client = null) {
  const executor = client || db;
  const result = await executor.query(
    `
      INSERT INTO audit_logs (actor_id, action, entity, entity_id, detail)
      VALUES ($1, $2, $3, $4, $5::jsonb)
      RETURNING id, actor_id, action, entity, entity_id, detail, created_at
    `,
    [actorId, action, entity, entityId, JSON.stringify(detail)]
  );
  return result.rows[0];
}

function buildAuditFilters(filters) {
  const clauses = [];
  const params = [];

  if (filters.actor_id !== undefined) {
    params.push(filters.actor_id);
    clauses.push(`a.actor_id = $${params.length}`);
  }
  if (filters.action) {
    params.push(filters.action);
    clauses.push(`a.action = $${params.length}`);
  }
  if (filters.entity) {
    params.push(filters.entity);
    clauses.push(`a.entity = $${params.length}`);
  }
  if (filters.entity_id) {
    params.push(filters.entity_id);
    clauses.push(`a.entity_id = $${params.length}`);
  }
  if (filters.from) {
    params.push(filters.from);
    clauses.push(`a.created_at >= $${params.length}`);
  }
  if (filters.to) {
    params.push(filters.to);
    clauses.push(`a.created_at <= $${params.length}`);
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

async function listAudits(filters) {
  const { whereSql, params } = buildAuditFilters(filters);
  const offset = (filters.page - 1) * filters.limit;

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM audit_logs a ${whereSql}`,
    params
  );

  const dataParams = [...params, filters.limit, offset];
  const dataResult = await db.query(
    `
      SELECT
        a.id,
        a.actor_id,
        u.name AS actor_name,
        u.email AS actor_email,
        u.role AS actor_role,
        a.action,
        a.entity,
        a.entity_id,
        a.detail,
        a.created_at
      FROM audit_logs a
      LEFT JOIN users u ON u.id = a.actor_id
      ${whereSql}
      ORDER BY a.created_at DESC, a.id DESC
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

async function listByEntity(entity, entityId, limit = 50) {
  const result = await db.query(
    `
      SELECT
        a.id,
        a.actor_id,
        u.name AS actor_name,
        u.email AS actor_email,
        a.action,
        a.entity,
        a.entity_id,
        a.detail,
        a.created_at
      FROM audit_logs a
      LEFT JOIN users u ON u.id = a.actor_id
      WHERE a.entity = $1 AND a.entity_id = $2
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT $3
    `,
    [entity, String(entityId), limit]
  );
  return result.rows;
}

module.exports = {
  insertAudit,
  listAudits,
  listByEntity,
};
