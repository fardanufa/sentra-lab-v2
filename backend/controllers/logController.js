const logService = require('../services/logService');
const { validateLogQuery } = require('../validators/logValidator');

async function list(req, res, next) {
  try {
    const filters = validateLogQuery(req.query);
    const result = await logService.listLogs({ user: req.user, filters });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { list };
