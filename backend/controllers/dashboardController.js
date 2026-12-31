const dashboardService = require('../services/dashboardService');

async function summary(req, res, next) {
  try {
    return res.status(200).json(await dashboardService.getDashboardSummary(req.user));
  } catch (err) {
    return next(err);
  }
}

module.exports = { summary };
