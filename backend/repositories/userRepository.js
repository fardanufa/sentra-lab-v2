const db = require('../utils/db');

const USER_WITH_UNIT_SQL = `
  SELECT
    u.id,
    u.unit_id,
    un.code AS unit_code,
    un.name AS unit_name,
    u.name,
    u.email,
    u.password_hash,
    u.role,
    u.is_active
  FROM users u
  JOIN units un ON un.id = u.unit_id
`;

async function findByEmail(email) {
  const result = await db.query(
    `${USER_WITH_UNIT_SQL} WHERE LOWER(u.email) = LOWER($1) LIMIT 1`,
    [email]
  );
  return result.rows[0] || null;
}

async function findById(id) {
  const result = await db.query(
    `${USER_WITH_UNIT_SQL} WHERE u.id = $1 LIMIT 1`,
    [id]
  );
  return result.rows[0] || null;
}

module.exports = {
  findByEmail,
  findById,
};
