const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const Meal = require('../models/Meal');
const Order = require('../models/Order');

// @desc Get basic site stats (restaurants count, customers count, average rating)
// @route GET /api/stats
// @access Public
const getStats = async (req, res) => {
  try {
    const restaurantsCount = await Restaurant.countDocuments({ isActive: true });
    const customersCount = await User.countDocuments({ role: 'customer' });
    const mealsCount = await Meal.countDocuments({ isActive: true });

    // compute average of restaurant ratings and total number of ratings
    const agg = await Restaurant.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, avgRating: { $avg: '$rating.average' }, totalRatings: { $sum: '$rating.count' } } }
    ]);

    const averageRating = (agg && agg[0] && agg[0].avgRating) ? Number(agg[0].avgRating.toFixed(2)) : 0;
    const totalRatings = (agg && agg[0] && agg[0].totalRatings) ? Number(agg[0].totalRatings) : 0;

    res.json({ success: true, data: { restaurantsCount, customersCount, mealsCount, averageRating, totalRatings } });
  } catch (err) {
    console.error('Get stats error', err);
    res.status(500).json({ success: false, message: 'Error fetching stats', error: err.message });
  }
};

// @desc Get admin dashboard stats including total revenue
// @route GET /api/stats/admin/dashboard
// @access Admin only
const getAdminDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'customer' });
    const totalRestaurants = await Restaurant.countDocuments({ isActive: true });
    const totalMeals = await Meal.countDocuments({ isActive: true });
    
    // Calculate total revenue from completed orders
    const revenueData = await Order.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalPrice' } } }
    ]);
    
    const totalRevenue = (revenueData && revenueData[0]) ? revenueData[0].totalRevenue : 0;

    res.json({ 
      success: true, 
      data: { 
        totalUsers, 
        totalRestaurants, 
        totalMeals, 
        totalRevenue 
      } 
    });
  } catch (err) {
    console.error('Get admin dashboard stats error', err);
    res.status(500).json({ success: false, message: 'Error fetching dashboard stats', error: err.message });
  }
};

module.exports = { getStats, getAdminDashboardStats };
