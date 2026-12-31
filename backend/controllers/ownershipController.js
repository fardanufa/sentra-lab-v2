const service = require('../services/ownershipService');
const {
  validateOwnershipQuery,
  validateCreateOwnership,
  validateReviewOwnership,
} = require('../validators/ownershipValidator');
const { parsePositiveInt } = require('../validators/queryValidator');

async function list(req, res, next) {
  try {
    const filters = validateOwnershipQuery(req.query);
    return res.status(200).json(await service.listOwnership({ user: req.user, filters }));
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = validateCreateOwnership(req.body);
    const created = await service.createOwnership({ user: req.user, data, req });
    return res.status(201).json({ data: created });
  } catch (err) {
    return next(err);
  }
}

async function review(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, undefined, 'id');
    const data = validateReviewOwnership(req.body);
    const updated = await service.reviewOwnership({ user: req.user, id, data, req });
    return res.status(200).json({ data: updated });
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, create, review };
