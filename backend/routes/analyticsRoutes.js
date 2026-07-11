const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { getSummary } = require('../controllers/analyticsController');

router.get('/summary', requireAuth, requireRole('admin'), getSummary);

module.exports = router;
