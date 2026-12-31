const HttpError = require('../utils/httpError');

function parsePositiveInt(value, fallback, fieldName) {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new HttpError(400, `${fieldName} harus bilangan bulat positif`, 'VALIDATION_ERROR');
  }
  return parsed;
}

function parseDate(value, fieldName) {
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

function validatePageQuery(query = {}, defaultLimit = 20) {
  const page = parsePositiveInt(query.page, 1, 'page');
  const limit = Math.min(parsePositiveInt(query.limit, defaultLimit, 'limit'), 100);
  const from = parseDate(query.from, 'from');
  const to = parseDate(query.to, 'to');
  if (from && to && new Date(from) > new Date(to)) {
    throw new HttpError(400, 'Rentang waktu from tidak boleh melebihi to', 'VALIDATION_ERROR');
  }
  return { page, limit, from, to };
}

function optionalPositiveInt(value, fieldName) {
  if (value === undefined || value === '') return undefined;
  return parsePositiveInt(value, undefined, fieldName);
}

module.exports = {
  parsePositiveInt,
  parseDate,
  validatePageQuery,
  optionalPositiveInt,
};
