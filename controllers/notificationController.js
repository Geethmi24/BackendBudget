const Notification = require('../models/Notification');

// @desc    Get notifications for current user (or for admin role)
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'admin') {
      // admins see role-based notifications for admin and any unassigned system messages
      filter = { $or: [{ role: 'admin' }, { role: 'system' }] };
    } else {
      // normal users see notifications addressed to them or to their role
      filter = { $or: [{ recipient: req.user._id }, { role: 'restaurant_owner' }] };
    }

    const notifs = await Notification.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: notifs });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, message: 'Error fetching notifications', error: error.message });
  }
};

module.exports = { getNotifications };
