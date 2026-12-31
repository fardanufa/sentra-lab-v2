const router = require('express').Router();
const logController = require('../controllers/logController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/', requireAuth, logController.list);

module.exports = router;
