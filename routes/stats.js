const express = require('express');
const router = express.Router();
const { getStats, getAdminDashboardStats } = require('../controllers/statsController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getStats);

// Admin dashboard stats endpoint
router.get('/admin/dashboard', protect, authorize('admin'), getAdminDashboardStats);

module.exports = router;
