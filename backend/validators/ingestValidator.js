const crypto = require('crypto');
const HttpError = require('../utils/httpError');

const REQUIRED_EVENT_FIELDS = [
  'event_id',
  'timestamp',
  'hostname',
  'method',
  'path',
  'status',
  'request_time',
  'test_id',
];

function validateIngestBatch(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Payload ingest tidak valid', 'INVALID_BATCH');
  }
  if (body.schema_version !== 1) {
    throw new HttpError(400, 'Versi schema ingest tidak didukung', 'INVALID_SCHEMA');
  }
  if (typeof body.batch_id !== 'string' || !body.batch_id.trim()) {
    throw new HttpError(400, 'batch_id wajib diisi', 'INVALID_BATCH');
  }
  if (!Array.isArray(body.events) || body.events.length === 0 || body.events.length > 100) {
    throw new HttpError(400, 'Jumlah event harus antara 1 sampai 100', 'INVALID_BATCH');
  }

  const events = body.events.map((event, index) => {
    if (!event || typeof event !== 'object' || Array.isArray(event)) {
      throw new HttpError(400, `Event ke-${index + 1} tidak valid`, 'INVALID_EVENT');
    }

    for (const field of REQUIRED_EVENT_FIELDS) {
      if (event[field] === undefined || event[field] === null) {
        throw new HttpError(400, `Event ke-${index + 1} kehilangan field ${field}`, 'INVALID_EVENT');
      }
    }

    if (typeof event.event_id !== 'string' || !event.event_id.trim()) {
      throw new HttpError(400, `event_id pada event ke-${index + 1} tidak valid`, 'INVALID_EVENT');
    }
    if (typeof event.hostname !== 'string' || !event.hostname.trim()) {
      throw new HttpError(400, `hostname pada event ke-${index + 1} tidak valid`, 'INVALID_EVENT');
    }
    if (typeof event.method !== 'string' || !event.method.trim()) {
      throw new HttpError(400, `method pada event ke-${index + 1} tidak valid`, 'INVALID_EVENT');
    }
    if (typeof event.path !== 'string' || !event.path.trim()) {
      throw new HttpError(400, `path pada event ke-${index + 1} tidak valid`, 'INVALID_EVENT');
    }
    if (!Number.isInteger(event.status) || event.status < 100 || event.status > 599) {
      throw new HttpError(400, `status pada event ke-${index + 1} tidak valid`, 'INVALID_EVENT');
    }
    if (typeof event.request_time !== 'number' || !Number.isFinite(event.request_time) || event.request_time < 0) {
      throw new HttpError(400, `request_time pada event ke-${index + 1} tidak valid`, 'INVALID_EVENT');
    }

    const eventAt = new Date(event.timestamp);
    if (Number.isNaN(eventAt.getTime())) {
      throw new HttpError(400, `timestamp pada event ke-${index + 1} tidak valid`, 'INVALID_EVENT');
    }

    return {
      ...event,
      event_id: event.event_id.trim(),
      hostname: event.hostname.trim().toLowerCase(),
      timestamp: eventAt.toISOString(),
      test_id: typeof event.test_id === 'string' ? event.test_id : String(event.test_id),
    };
  });

  return { batch_id: body.batch_id.trim(), events };
}

function hashAgentToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
  validateIngestBatch,
  hashAgentToken,
};
