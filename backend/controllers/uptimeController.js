const uptimeService = require('../services/uptimeService');
const { validateUptimeQuery } = require('../validators/uptimeValidator');

async function list(req, res, next) {
  try {
    const filters = validateUptimeQuery(req.query);
    const result = await uptimeService.listUptime({ user: req.user, filters });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { list };
