const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const activityLogController = require('../controllers/activityLogController');

// Get all activity logs (admin only)
router.get('/', protect, authorize('admin'), activityLogController.getActivityLogs);

// Get activity logs for a specific user (admin only)
router.get('/user/:userId', protect, authorize('admin'), activityLogController.getUserActivityLogs);

// Get activity logs by role (admin only)
router.get('/role/:role', protect, authorize('admin'), activityLogController.getActivityLogsByRole);

module.exports = router;
