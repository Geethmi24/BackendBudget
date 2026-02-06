 const Order = require('../models/Order');
const Message = require('../models/Message');
const mongoose = require('mongoose');

exports.createOrder = async (req, res) => {
  try {
    const { restaurantId, menuId, menuName, customerId, customerName, quantity, unitPrice, totalPrice } = req.body;
    if (!restaurantId || !menuId || !menuName || !customerName) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    const q = Number(quantity) || 1;
    const up = Number(unitPrice) || Number(req.body.price) || 0;
    const tp = Number(totalPrice) || (q * up);

    const order = await Order.create({ restaurantId, menuId, menuName, customerId, customerName, quantity: q, unitPrice: up, totalPrice: tp, status: 'pending' });
    return res.status(201).json({ success: true, data: order });
  } catch (err) {
    console.error('createOrder error', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// Cancel order (only if pending)
exports.cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};
    if (!id) return res.status(400).json({ success: false, message: 'Missing id' });
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ success: false, message: 'Invalid order id' });
    const order = await Order.findById(id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.status !== 'pending') return res.status(400).json({ success: false, message: 'Only pending orders can be cancelled' });
    order.status = 'rejected';
    if (reason) order.rejectionReason = reason;
    await order.save();
    // create message to user
    try {
      const msgText = reason ? `Your order for ${order.menuName} was rejected because ${reason}` : `Your order for ${order.menuName} has been cancelled.`;
      await Message.create({ userId: order.customerId, orderId: order._id, restaurantId: order.restaurantId, text: msgText, isRead: false });
    } catch(e){console.error('message create failed', e);}    
    return res.status(200).json({ success: true, data: order });
  } catch (err) {
    console.error('cancelOrder error', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!id || !status) return res.status(400).json({ success: false, message: 'Missing id or status' });
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ success: false, message: 'Invalid order id' });
    if (!['pending','approved','in_process','completed','rejected'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid status' });
    const order = await Order.findById(id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    // If owner 'approves' an order, immediately mark as completed per requirement
    if (status === 'approved') {
      order.status = 'completed';
      order.completedAt = new Date();
    } else {
      order.status = status;
    }
    // if rejected with a reason, save reason
    if (status === 'rejected') {
      const { reason } = req.body || {};
      if (reason) order.rejectionReason = reason;
    }
    await order.save();
    // create message for customer about status change
    try {
      let text = `Your order ${order.menuName || order._id} status changed to ${order.status}`;
      if (order.status === 'rejected') {
        const reasonText = order.rejectionReason || (req.body && req.body.reason) || 'the item is currently out of stock';
        text = `Your order for ${order.menuName || order._id} was rejected because ${reasonText}.`;
      }
      await Message.create({ userId: order.customerId, orderId: order._id, restaurantId: order.restaurantId, text, isRead: false });
    } catch (e) {
      console.error('Could not create message for status change', e);
    }
    return res.status(200).json({ success: true, data: order });
  } catch (err) {
    console.error('updateOrderStatus error', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.getCustomerOrders = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!customerId) return res.status(400).json({ success: false, message: 'Missing customerId' });
    const orders = await Order.find({ customerId }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: orders });
  } catch (err) {
    console.error('getCustomerOrders error', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.getRestaurantOrders = async (req, res) => {
  try {
    const { restaurantId } = req.params;
    if (!restaurantId) return res.status(400).json({ success: false, message: 'Missing restaurantId' });
    const orders = await Order.find({ restaurantId }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: orders });
  } catch (err) {
    console.error('getRestaurantOrders error', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// GET /api/orders?restaurantId=<id>
exports.listOrders = async (req, res) => {
  try {
    const { restaurantId } = req.query;
    if (!restaurantId) return res.status(400).json({ success: false, message: 'restaurantId required' });
    const orders = await Order.find({ restaurantId }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: orders });
  } catch (err) {
    console.error('listOrders error', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// Auto-cancel completed orders that are not collected within 2 hours
exports.autoCancelExpiredOrders = async (req, res) => {
  try {
    const now = new Date();
    const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000);
    
    // Find completed orders that were completed more than 2 hours ago
    const expiredOrders = await Order.find({
      status: 'completed',
      completedAt: { $lt: twoHoursAgo }
    }).populate('restaurantId customerId');
    
    const Notification = require('../models/Notification');
    const cancelledOrderIds = [];
    
    for (const order of expiredOrders) {
      // Change status to rejected with reason
      order.status = 'rejected';
      order.rejectionReason = 'Order auto-cancelled - not collected within 2 hours of completion';
      await order.save();
      cancelledOrderIds.push(order._id);
      
      // Create message for customer
      try {
        const msgText = `Your order for ${order.menuName} has been automatically cancelled as it was not collected within 2 hours of completion.`;
        await Message.create({ 
          userId: order.customerId._id, 
          orderId: order._id, 
          restaurantId: order.restaurantId._id, 
          text: msgText, 
          isRead: false 
        });
      } catch(e){console.error('Could not create customer message', e);}
      
      // Create notification for restaurant owner
      try {
        await Notification.create({
          recipient: order.restaurantId.owner,
          role: 'restaurant_owner',
          type: 'order_auto_cancelled',
          message: `Order for ${order.customerName} (${order.menuName}) has been automatically cancelled as it was not collected within 2 hours of completion.`,
          data: { orderId: order._id, orderName: order.menuName, customerName: order.customerName }
        });
      } catch(e){console.error('Could not create notification', e);}
    }
    
    return res.status(200).json({ 
      success: true, 
      message: `Auto-cancelled ${cancelledOrderIds.length} expired orders`,
      cancelledCount: cancelledOrderIds.length,
      cancelledOrderIds
    });
  } catch (err) {
    console.error('autoCancelExpiredOrders error', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

