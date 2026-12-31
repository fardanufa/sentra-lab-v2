const riskService = require('../services/riskService');

function parseAssetFilter(query) {
  return typeof query.asset_id === 'string' && query.asset_id.trim()
    ? { asset_id: query.asset_id.trim().toUpperCase() }
    : {};
}

async function list(req, res, next) {
  try {
    const result = await riskService.listRisks({
      user: req.user,
      filters: parseAssetFilter(req.query),
    });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function recompute(req, res, next) {
  try {
    const result = await riskService.recomputeRisks();
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, recompute };
