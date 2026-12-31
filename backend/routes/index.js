const router = require('express').Router();
const authRoutes = require('./authRoutes');
const assetRoutes = require('./assetRoutes');
const auditRoutes = require('./auditRoutes');
const ingestRoutes = require('./ingestRoutes');
const logRoutes = require('./logRoutes');
const uptimeRoutes = require('./uptimeRoutes');
const vulnerabilityRoutes = require('./vulnerabilityRoutes');
const riskRoutes = require('./riskRoutes');
const ownershipRoutes = require('./ownershipRoutes');
const dashboardRoutes = require('./dashboardRoutes');

router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.use('/dashboard', dashboardRoutes);
router.use('/auth', authRoutes);
router.use('/assets', assetRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/ingest', ingestRoutes);
router.use('/logs', logRoutes);
router.use('/uptime', uptimeRoutes);
router.use('/vulnerabilities', vulnerabilityRoutes);
router.use('/risks', riskRoutes);
router.use('/ownership-requests', ownershipRoutes);

module.exports = router;
