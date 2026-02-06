const Review = require('../models/Review');
const Order = require('../models/Order');

// POST /api/reviews
exports.createReview = async (req, res, next) => {
  try {
    const { restaurantId, orderId, customerId, rating, comment } = req.body;
    if (!restaurantId || !orderId || !customerId || !rating) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    // ensure order exists and is completed
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (String(order.customerId) !== String(customerId) && String(order.customerName) !== String(req.body.customerName || '')) {
      // still allow if customerName matches when no customerId provided
    }
    if (order.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Review allowed only for completed orders' });
    }

    // prevent duplicate review for same order
    const existing = await Review.findOne({ orderId });
    if (existing) return res.status(409).json({ success: false, message: 'Review already submitted for this order' });

    const review = await Review.create({ restaurantId, orderId, customerId, rating, comment });
    return res.status(201).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};

// GET /api/reviews/restaurant/:restaurantId
exports.getReviewsByRestaurant = async (req, res, next) => {
  try {
    const { restaurantId } = req.params;
    const reviews = await Review.find({ restaurantId })
      .populate({ path: 'customerId', select: 'fullName name' })
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

// GET /api/reviews?restaurantId=<id>
exports.getReviewsByRestaurantQuery = async (req, res, next) => {
  try {
    const { restaurantId } = req.query;
    if (!restaurantId) return res.status(400).json({ success: false, message: 'restaurantId required' });
    const reviews = await Review.find({ restaurantId })
      .populate({ path: 'customerId', select: 'fullName name' })
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

// GET /api/reviews/order/:orderId
exports.getReviewByOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const review = await Review.findOne({ orderId }).populate({ path: 'customerId', select: 'fullName name' });
    if (!review) return res.status(404).json({ success: false, data: null });
    return res.status(200).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};

// GET /api/reviews/owner/:ownerId - all reviews for restaurants owned by an owner
exports.getReviewsByOwner = async (req, res, next) => {
  try {
    const { ownerId } = req.params;
    // find restaurants owned by this owner
    const Restaurant = require('../models/Restaurant');
    const rests = await Restaurant.find({ owner: ownerId }).select('_id');
    const ids = rests.map(r => r._id);
    const reviews = await Review.find({ restaurantId: { $in: ids } })
      .populate({ path: 'customerId', select: 'fullName name' })
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};
