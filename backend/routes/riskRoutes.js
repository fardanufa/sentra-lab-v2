const router = require('express').Router();
const riskController = require('../controllers/riskController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

router.get('/', requireAuth, riskController.list);
router.post('/recompute', requireAuth, requireRole('admin'), riskController.recompute);

module.exports = router;
