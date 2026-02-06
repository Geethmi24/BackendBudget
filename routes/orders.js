const express = require('express');
const router = express.Router();
const controller = require('../controllers/orderController');
const activityLogController = require('../controllers/activityLogController');
const { protect, authorize } = require('../middleware/auth');

// Support query-based listing: GET /api/orders?restaurantId=<id>
router.get('/', controller.listOrders);

// Create order
router.post('/', controller.createOrder);

// Auto-cancel expired orders
router.post('/auto-cancel/expired', controller.autoCancelExpiredOrders);

// Admin: Get all orders
router.get('/admin/all-orders', protect, authorize('admin'), activityLogController.getAllOrders);

// Admin: Approve order
router.put('/admin/:orderId/approve', protect, authorize('admin'), activityLogController.adminApproveOrder);

// Admin: Cancel order
router.put('/admin/:orderId/cancel', protect, authorize('admin'), activityLogController.adminCancelOrder);

// Update status
// Update status (support PATCH and PUT)
router.patch('/:id/status', controller.updateOrderStatus);
router.put('/:id/status', controller.updateOrderStatus);
// Cancel order
router.patch('/:id/cancel', controller.cancelOrder);

// Get customer orders
router.get('/customer/:customerId', controller.getCustomerOrders);

// Get restaurant orders
router.get('/restaurant/:restaurantId', controller.getRestaurantOrders);

module.exports = router;
