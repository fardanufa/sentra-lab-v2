const HttpError = require('../utils/httpError');

function parsePositiveInt(value, fallback, fieldName) {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new HttpError(400, `${fieldName} harus bilangan bulat positif`, 'VALIDATION_ERROR');
  }
  return parsed;
}

function parseIsoDate(value, fieldName) {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string') {
    throw new HttpError(400, `${fieldName} harus format tanggal ISO valid`, 'VALIDATION_ERROR');
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new HttpError(400, `${fieldName} harus format tanggal ISO valid`, 'VALIDATION_ERROR');
  }
  return date.toISOString();
}

function validateAuditQuery(query = {}) {
  const page = parsePositiveInt(query.page, 1, 'page');
  const limit = Math.min(parsePositiveInt(query.limit, 20, 'limit'), 100);
  const actor_id = query.actor_id !== undefined && query.actor_id !== ''
    ? parsePositiveInt(query.actor_id, undefined, 'actor_id')
    : undefined;

  const action = typeof query.action === 'string' && query.action.trim()
    ? query.action.trim().slice(0, 80)
    : undefined;
  const entity = typeof query.entity === 'string' && query.entity.trim()
    ? query.entity.trim().slice(0, 60)
    : undefined;
  const entity_id = typeof query.entity_id === 'string' && query.entity_id.trim()
    ? query.entity_id.trim().slice(0, 64)
    : undefined;

  const from = parseIsoDate(query.from, 'from');
  const to = parseIsoDate(query.to, 'to');
  if (from && to && new Date(from) > new Date(to)) {
    throw new HttpError(400, 'Rentang waktu from tidak boleh melebihi to', 'VALIDATION_ERROR');
  }

  return { page, limit, actor_id, action, entity, entity_id, from, to };
}

module.exports = {
  validateAuditQuery,
};
