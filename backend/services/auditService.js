const auditRepository = require('../repositories/auditRepository');

const SENSITIVE_KEY_PATTERN = /(password|token|secret|authorization|cookie|hash)/i;

function sanitizeDetail(value) {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDetail(item));
  }
  if (typeof value === 'object') {
    const clean = {};
    for (const [key, entry] of Object.entries(value)) {
      clean[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[REDACTED]' : sanitizeDetail(entry);
    }
    return clean;
  }
  return value;
}

async function recordAudit({ actorId = null, action, entity, entityId = null, detail = {}, client = null }) {
  return auditRepository.insertAudit(
    {
      actorId,
      action,
      entity,
      entityId: entityId !== null && entityId !== undefined ? String(entityId) : null,
      detail: sanitizeDetail(detail),
    },
    client
  );
}

async function recordAuditSafe(payload) {
  try {
    return await recordAudit(payload);
  } catch (err) {
    console.error(`[AUDIT] Gagal mencatat aktivitas ${payload.action}: ${err.message}`);
    return null;
  }
}

async function recordAccessDenied({ req, entity, entityId = null, reason }) {
  const actorId = req && req.user ? req.user.id : null;
  const detail = {
    reason,
    method: req ? req.method : undefined,
    path: req ? req.originalUrl : undefined,
    role: req && req.user ? req.user.role : undefined,
    unit_id: req && req.user ? req.user.unit_id : undefined,
  };
  return recordAuditSafe({
    actorId,
    action: 'access.denied',
    entity,
    entityId,
    detail,
  });
}

async function listAuditLogs(filters) {
  const { rows, total } = await auditRepository.listAudits(filters);
  return {
    data: rows,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      total_pages: Math.ceil(total / filters.limit) || 1,
    },
  };
}

async function getEntityHistory(entity, entityId, limit = 50) {
  return auditRepository.listByEntity(entity, entityId, limit);
}

module.exports = {
  sanitizeDetail,
  recordAudit,
  recordAuditSafe,
  recordAccessDenied,
  listAuditLogs,
  getEntityHistory,
};
