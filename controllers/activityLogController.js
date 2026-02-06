const ActivityLog = require('../models/ActivityLog');

// Log an activity
exports.logActivity = async (userId, userName, userRole, action, actionType, entityType, entityId, entityName, details, ipAddress = null) => {
  try {
    const log = new ActivityLog({
      userId,
      userName,
      userRole,
      action,
      actionType,
      entityType,
      entityId,
      entityName,
      details,
      ipAddress
    });
    await log.save();
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
};

// Get activity logs with filters
exports.getActivityLogs = async (req, res) => {
  try {
    const { userId, userRole, action, limit = 50, skip = 0 } = req.query;
    
    let query = {};
    if (userId) query.userId = userId;
    if (userRole) query.userRole = userRole;
    if (action) query.action = action;

    const logs = await ActivityLog.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await ActivityLog.countDocuments(query);

    res.json({
      success: true,
      data: logs,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip)
      }
    });
  } catch (err) {
    console.error('Error fetching activity logs:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch activity logs' });
  }
};

// Get activity logs for a specific user
exports.getUserActivityLogs = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50, skip = 0 } = req.query;

    const logs = await ActivityLog.find({ userId })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await ActivityLog.countDocuments({ userId });

    res.json({
      success: true,
      data: logs,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip)
      }
    });
  } catch (err) {
    console.error('Error fetching user activity logs:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch activity logs' });
  }
};

// Get activity logs by role
exports.getActivityLogsByRole = async (req, res) => {
  try {
    const { role } = req.params;
    const { limit = 50, skip = 0 } = req.query;

    const logs = await ActivityLog.find({ userRole: role })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await ActivityLog.countDocuments({ userRole: role });

    res.json({
      success: true,
      data: logs,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip)
      }
    });
  } catch (err) {
    console.error('Error fetching activity logs by role:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch activity logs' });
  }
};

// Get all orders for admin
exports.getAllOrders = async (req, res) => {
  try {
    const Order = require('../models/Order');
    const { status, restaurantId, customerId, limit = 50, skip = 0 } = req.query;

    let query = {};
    if (status) query.status = status;
    if (restaurantId) query.restaurantId = restaurantId;
    if (customerId) query.customerId = customerId;

    const orders = await Order.find(query)
      .populate('restaurantId', 'name')
      .populate('customerId', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      data: orders,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip)
      }
    });
  } catch (err) {
    console.error('Error fetching all orders:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch orders' });
  }
};

// Admin approve order
exports.adminApproveOrder = async (req, res) => {
  try {
    const Order = require('../models/Order');
    const { orderId } = req.params;
    const { adminNote } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.status = 'approved';
    if (adminNote) order.adminNote = adminNote;
    await order.save();

    // Log the activity
    exports.logActivity(
      req.user._id,
      req.user.fullName,
      'admin',
      'approved_order',
      'update',
      'order',
      orderId,
      `Order ${orderId}`,
      { previousStatus: 'pending', newStatus: 'approved', adminNote }
    );

    res.json({ success: true, message: 'Order approved', data: order });
  } catch (err) {
    console.error('Error approving order:', err);
    res.status(500).json({ success: false, message: 'Failed to approve order' });
  }
};

// Admin cancel order
exports.adminCancelOrder = async (req, res) => {
  try {
    const Order = require('../models/Order');
    const { orderId } = req.params;
    const { cancellationReason } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.status = 'rejected';
    order.rejectionReason = cancellationReason || 'Cancelled by admin';
    await order.save();

    // Log the activity
    exports.logActivity(
      req.user._id,
      req.user.fullName,
      'admin',
      'cancelled_order',
      'update',
      'order',
      orderId,
      `Order ${orderId}`,
      { previousStatus: order.status, newStatus: 'rejected', reason: cancellationReason }
    );

    res.json({ success: true, message: 'Order cancelled', data: order });
  } catch (err) {
    console.error('Error cancelling order:', err);
    res.status(500).json({ success: false, message: 'Failed to cancel order' });
  }
};
