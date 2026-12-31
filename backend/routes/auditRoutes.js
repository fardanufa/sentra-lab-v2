const router = require('express').Router();
const auditController = require('../controllers/auditController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

router.get('/', requireAuth, requireRole('admin'), auditController.list);

module.exports = router;
