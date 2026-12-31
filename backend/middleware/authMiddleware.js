const authService = require('../services/authService');
const auditService = require('../services/auditService');
const HttpError = require('../utils/httpError');

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new HttpError(401, 'Autentikasi diperlukan', 'AUTH_REQUIRED');
    }
    const tokenUser = authService.verifyAccessToken(token);
    req.user = await authService.getProfile(tokenUser.id);
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRole(...allowedRoles) {
  return async (req, res, next) => {
    if (!req.user) {
      return next(new HttpError(401, 'Autentikasi diperlukan', 'AUTH_REQUIRED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      await auditService.recordAccessDenied({
        req,
        entity: 'endpoint',
        entityId: req.originalUrl,
        reason: `role_not_allowed:${req.user.role}`,
      });
      return next(new HttpError(403, 'Akses ditolak', 'FORBIDDEN_ROLE'));
    }
    return next();
  };
}

function canAccessUnit(user, targetUnitId) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return Number(targetUnitId) === Number(user.unit_id);
}

function requireUnitAccess(getUnitId, entity = 'resource') {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        throw new HttpError(401, 'Autentikasi diperlukan', 'AUTH_REQUIRED');
      }
      if (req.user.role === 'admin') {
        return next();
      }
      const targetUnitId = await getUnitId(req);
      if (targetUnitId == null) {
        throw new HttpError(404, 'Tidak ditemukan', 'NOT_FOUND');
      }
      if (!canAccessUnit(req.user, targetUnitId)) {
        await auditService.recordAccessDenied({
          req,
          entity,
          entityId: req.params ? req.params.id || null : null,
          reason: `cross_unit_access:${targetUnitId}`,
        });
        throw new HttpError(403, 'Akses ditolak untuk unit lain', 'FORBIDDEN_UNIT');
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  requireAuth,
  requireRole,
  requireUnitAccess,
  canAccessUnit,
};
