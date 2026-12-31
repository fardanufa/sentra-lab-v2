const router = require('express').Router();
const dashboardController = require('../controllers/dashboardController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/', requireAuth, dashboardController.summary);

module.exports = router;
