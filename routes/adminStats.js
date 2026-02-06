const express = require('express');
const jwt = require('jsonwebtoken');
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const Meal = require('../models/Meal');
const Order = require('../models/Order');

const router = express.Router();

// Admin stats protection middleware
const protectAdmin = (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Not authorized to access this route' 
      });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.admin = decoded;
      
      if (!req.admin || !req.admin.id) {
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid admin token' 
        });
      }
    } catch (error) {
      return res.status(401).json({ 
        success: false, 
        message: 'Token is invalid or expired' 
      });
    }
    
    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false, 
      message: 'Not authorized to access this route' 
    });
  }
};

// GET admin dashboard stats
router.get('/dashboard', protectAdmin, async (req, res) => {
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
});

module.exports = router;
