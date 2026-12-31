const net = require('net');
const HttpError = require('../utils/httpError');

const VALID_CRITICALITY = new Set(['rendah', 'sedang', 'tinggi', 'sangat_tinggi']);
const VALID_DATA_ORIGIN = new Set(['OBSERVED_LAB', 'SYNTHETIC', 'DERIVED_LAB']);
const ASSET_ID_PATTERN = /^[A-Za-z0-9_-]{3,20}$/;
const HOSTNAME_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;

function parsePositiveInt(value, fieldName) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new HttpError(400, `${fieldName} harus bilangan bulat positif`, 'VALIDATION_ERROR');
  }
  return parsed;
}

function validateAssetId(rawId) {
  const id = typeof rawId === 'string' ? rawId.trim().toUpperCase() : '';
  if (!ASSET_ID_PATTERN.test(id)) {
    throw new HttpError(400, 'Format ID aset tidak valid', 'VALIDATION_ERROR');
  }
  return id;
}

function validateEndpoint(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new HttpError(400, 'Endpoint wajib diisi', 'VALIDATION_ERROR');
  }
  const value = raw.trim();
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new HttpError(400, 'Endpoint harus URL http/https yang valid', 'VALIDATION_ERROR');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new HttpError(400, 'Endpoint harus menggunakan http atau https', 'VALIDATION_ERROR');
  }
  return value;
}

function validateHostname(raw) {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (!value || value.length > 255 || !HOSTNAME_PATTERN.test(value)) {
    throw new HttpError(400, 'Format hostname tidak valid', 'VALIDATION_ERROR');
  }
  return value;
}

function validateIp(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw !== 'string' || net.isIP(raw.trim()) === 0) {
    throw new HttpError(400, 'Format alamat IP tidak valid', 'VALIDATION_ERROR');
  }
  return raw.trim();
}

function validateAssetQuery(query = {}) {
  const page = query.page !== undefined && query.page !== ''
    ? parsePositiveInt(query.page, 'page')
    : 1;
  const limit = query.limit !== undefined && query.limit !== ''
    ? Math.min(parsePositiveInt(query.limit, 'limit'), 100)
    : 20;
  const unit_id = query.unit_id !== undefined && query.unit_id !== ''
    ? parsePositiveInt(query.unit_id, 'unit_id')
    : undefined;

  let criticality;
  if (query.criticality !== undefined && query.criticality !== '') {
    criticality = String(query.criticality).trim().toLowerCase();
    if (!VALID_CRITICALITY.has(criticality)) {
      throw new HttpError(400, 'Nilai criticality tidak valid', 'VALIDATION_ERROR');
    }
  }

  const search = typeof query.search === 'string' && query.search.trim()
    ? query.search.trim().slice(0, 120)
    : undefined;

  return { page, limit, unit_id, criticality, search };
}

function validateCreateAsset(body) {
  const payload = body && typeof body === 'object' ? body : {};
  const id = payload.id !== undefined && payload.id !== ''
    ? validateAssetId(payload.id)
    : undefined;

  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  if (!name || name.length > 120) {
    throw new HttpError(400, 'Nama aset wajib diisi (maksimal 120 karakter)', 'VALIDATION_ERROR');
  }

  const unit_id = parsePositiveInt(payload.unit_id, 'unit_id');
  const pic_user_id = payload.pic_user_id === null || payload.pic_user_id === undefined || payload.pic_user_id === ''
    ? null
    : parsePositiveInt(payload.pic_user_id, 'pic_user_id');

  const hostname = validateHostname(payload.hostname);
  const ip = validateIp(payload.ip);
  const endpoint = validateEndpoint(payload.endpoint);

  const criticality = typeof payload.criticality === 'string'
    ? payload.criticality.trim().toLowerCase()
    : '';
  if (!VALID_CRITICALITY.has(criticality)) {
    throw new HttpError(400, 'criticality harus salah satu dari rendah, sedang, tinggi, sangat_tinggi', 'VALIDATION_ERROR');
  }

  const data_origin = payload.data_origin === undefined || payload.data_origin === ''
    ? 'SYNTHETIC'
    : String(payload.data_origin).trim().toUpperCase();
  if (!VALID_DATA_ORIGIN.has(data_origin)) {
    throw new HttpError(400, 'Nilai data_origin tidak valid', 'VALIDATION_ERROR');
  }

  return { id, unit_id, pic_user_id, name, hostname, ip, endpoint, criticality, data_origin };
}

function validateUpdateAsset(body) {
  const payload = body && typeof body === 'object' ? body : {};
  const updates = {};

  if (Object.prototype.hasOwnProperty.call(payload, 'name')) {
    const name = typeof payload.name === 'string' ? payload.name.trim() : '';
    if (!name || name.length > 120) {
      throw new HttpError(400, 'Nama aset tidak valid (maksimal 120 karakter)', 'VALIDATION_ERROR');
    }
    updates.name = name;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'hostname')) {
    updates.hostname = validateHostname(payload.hostname);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'ip')) {
    updates.ip = validateIp(payload.ip);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'endpoint')) {
    updates.endpoint = validateEndpoint(payload.endpoint);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'criticality')) {
    const criticality = typeof payload.criticality === 'string'
      ? payload.criticality.trim().toLowerCase()
      : '';
    if (!VALID_CRITICALITY.has(criticality)) {
      throw new HttpError(400, 'Nilai criticality tidak valid', 'VALIDATION_ERROR');
    }
    updates.criticality = criticality;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'unit_id')) {
    updates.unit_id = parsePositiveInt(payload.unit_id, 'unit_id');
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'pic_user_id')) {
    updates.pic_user_id = payload.pic_user_id === null || payload.pic_user_id === ''
      ? null
      : parsePositiveInt(payload.pic_user_id, 'pic_user_id');
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'data_origin')) {
    const data_origin = typeof payload.data_origin === 'string'
      ? payload.data_origin.trim().toUpperCase()
      : '';
    if (!VALID_DATA_ORIGIN.has(data_origin)) {
      throw new HttpError(400, 'Nilai data_origin tidak valid', 'VALIDATION_ERROR');
    }
    updates.data_origin = data_origin;
  }

  if (Object.keys(updates).length === 0) {
    throw new HttpError(400, 'Tidak ada field yang diperbarui', 'VALIDATION_ERROR');
  }

  return updates;
}

module.exports = {
  VALID_CRITICALITY,
  VALID_DATA_ORIGIN,
  validateAssetId,
  validateAssetQuery,
  validateCreateAsset,
  validateUpdateAsset,
};
