const HttpError = require('../utils/httpError');
const { validatePageQuery, optionalPositiveInt } = require('./queryValidator');

function validateLogQuery(query = {}) {
  const base = validatePageQuery(query, 50);
  const asset_id = typeof query.asset_id === 'string' && query.asset_id.trim()
    ? query.asset_id.trim().toUpperCase()
    : undefined;
  const agent_id = typeof query.agent_id === 'string' && query.agent_id.trim()
    ? query.agent_id.trim()
    : undefined;
  const source = typeof query.source === 'string' && query.source.trim()
    ? query.source.trim().slice(0, 40)
    : undefined;
  const test_id = typeof query.test_id === 'string' && query.test_id.trim()
    ? query.test_id.trim().slice(0, 120)
    : undefined;
  const status = optionalPositiveInt(query.status, 'status');
  if (status !== undefined && (status < 100 || status > 599)) {
    throw new HttpError(400, 'status harus antara 100 sampai 599', 'VALIDATION_ERROR');
  }
  return { ...base, asset_id, agent_id, source, test_id, status };
}

module.exports = { validateLogQuery };
