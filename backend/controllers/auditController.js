const auditService = require('../services/auditService');
const { validateAuditQuery } = require('../validators/auditValidator');

async function list(req, res, next) {
  try {
    const filters = validateAuditQuery(req.query);
    const result = await auditService.listAuditLogs(filters);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
};
