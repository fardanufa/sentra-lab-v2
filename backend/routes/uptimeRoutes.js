const router = require('express').Router();
const uptimeController = require('../controllers/uptimeController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/', requireAuth, uptimeController.list);

module.exports = router;
