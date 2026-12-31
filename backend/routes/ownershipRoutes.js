const router = require('express').Router();
const controller = require('../controllers/ownershipController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

router.use(requireAuth);
router.get('/', controller.list);
router.post('/', requireRole('admin', 'pic'), controller.create);
router.patch('/:id', requireRole('admin'), controller.review);

module.exports = router;
