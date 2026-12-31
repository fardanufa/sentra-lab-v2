const assetService = require('../services/assetService');
const {
  validateAssetId,
  validateAssetQuery,
  validateCreateAsset,
  validateUpdateAsset,
} = require('../validators/assetValidator');

async function list(req, res, next) {
  try {
    const filters = validateAssetQuery(req.query);
    const result = await assetService.listAssets({ user: req.user, filters, req });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const id = validateAssetId(req.params.id);
    const result = await assetService.getAssetById({ user: req.user, id, req });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = validateCreateAsset(req.body);
    const asset = await assetService.createAsset({ user: req.user, data });
    return res.status(201).json({ data: asset });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = validateAssetId(req.params.id);
    const updates = validateUpdateAsset(req.body);
    const asset = await assetService.updateAsset({ user: req.user, id, updates, req });
    return res.status(200).json({ data: asset });
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = validateAssetId(req.params.id);
    const deleted = await assetService.deleteAsset({ user: req.user, id });
    return res.status(200).json({ data: deleted });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
