const HttpError = require('../utils/httpError');
const { validatePageQuery } = require('./queryValidator');

const VALID_STATUS = new Set(['online', 'offline']);

function validateUptimeQuery(query = {}) {
  const base = validatePageQuery(query, 50);
  const asset_id = typeof query.asset_id === 'string' && query.asset_id.trim()
    ? query.asset_id.trim().toUpperCase()
    : undefined;
  let status;
  if (query.status !== undefined && query.status !== '') {
    status = String(query.status).trim().toLowerCase();
    if (!VALID_STATUS.has(status)) {
      throw new HttpError(400, 'status harus online atau offline', 'VALIDATION_ERROR');
    }
  }
  return { ...base, asset_id, status };
}

module.exports = { validateUptimeQuery };
