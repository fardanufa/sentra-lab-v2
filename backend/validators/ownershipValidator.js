const HttpError = require('../utils/httpError');
const { validatePageQuery } = require('./queryValidator');

const VALID_ACTIONS = new Set(['claim', 'release']);
const VALID_STATUS = new Set(['pending', 'approved', 'rejected']);

function validateOwnershipQuery(query = {}) {
  const base = validatePageQuery(query, 20);
  const asset_id = typeof query.asset_id === 'string' && query.asset_id.trim()
    ? query.asset_id.trim().toUpperCase()
    : undefined;
  let status;
  if (query.status !== undefined && query.status !== '') {
    status = String(query.status).trim().toLowerCase();
    if (!VALID_STATUS.has(status)) throw new HttpError(400, 'Status pengajuan tidak valid', 'VALIDATION_ERROR');
  }
  return { ...base, asset_id, status };
}

function validateCreateOwnership(body) {
  const payload = body && typeof body === 'object' ? body : {};
  const asset_id = typeof payload.asset_id === 'string' ? payload.asset_id.trim().toUpperCase() : '';
  if (!asset_id) throw new HttpError(400, 'asset_id wajib diisi', 'VALIDATION_ERROR');
  const action = String(payload.action || '').trim().toLowerCase();
  if (!VALID_ACTIONS.has(action)) throw new HttpError(400, 'action harus claim atau release', 'VALIDATION_ERROR');
  const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
  if (!reason || reason.length > 2000) throw new HttpError(400, 'reason wajib diisi (maksimal 2000 karakter)', 'VALIDATION_ERROR');
  return { asset_id, action, reason };
}

function validateReviewOwnership(body) {
  const payload = body && typeof body === 'object' ? body : {};
  const decision = String(payload.status || '').trim().toLowerCase();
  if (decision !== 'approved' && decision !== 'rejected') {
    throw new HttpError(400, 'status harus approved atau rejected', 'VALIDATION_ERROR');
  }
  const review_note = payload.review_note === undefined || payload.review_note === null
    ? null
    : String(payload.review_note).trim().slice(0, 2000);
  return { status: decision, review_note };
}

module.exports = {
  validateOwnershipQuery,
  validateCreateOwnership,
  validateReviewOwnership,
  VALID_ACTIONS,
  VALID_STATUS,
};
