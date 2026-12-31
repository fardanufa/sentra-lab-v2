const router = require('express').Router();
const assetController = require('../controllers/assetController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.get('/', assetController.list);
router.get('/:id', assetController.getById);
router.post('/', requireRole('admin'), assetController.create);
router.patch('/:id', requireRole('admin', 'pic'), assetController.update);
router.delete('/:id', requireRole('admin'), assetController.remove);

module.exports = router;
