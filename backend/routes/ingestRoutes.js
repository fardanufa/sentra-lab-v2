const router = require('express').Router();
const ingestController = require('../controllers/ingestController');
const { ingestLimiter } = require('../middleware/rateLimiters');

router.post('/logs', ingestLimiter, ingestController.ingest);

module.exports = router;
