const express = require('express');
const jwt = require('jsonwebtoken');
const Activity = require('../models/Activity');

const router = express.Router();

// Admin activities protection middleware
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

// GET all activities with filtering
router.get('/', protectAdmin, async (req, res) => {
  try {
    const { userType, activityType, userId, limit = 100, skip = 0 } = req.query;
    
    // Build filter object
    const filter = {};
    
    if (userType) {
      filter.userType = userType;
    }
    
    if (activityType) {
      filter.activityType = activityType;
    }
    
    if (userId) {
      filter.userId = userId;
    }

    // Fetch activities with pagination
    const activities = await Activity.find(filter)
      .populate('userId', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    // Get total count for pagination
    const total = await Activity.countDocuments(filter);

    res.json({
      success: true,
      data: {
        activities,
        pagination: {
          total,
          limit: parseInt(limit),
          skip: parseInt(skip),
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (err) {
    console.error('Get activities error', err);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching activities', 
      error: err.message 
    });
  }
});

// GET activities summary/stats
router.get('/stats/summary', protectAdmin, async (req, res) => {
  try {
    const { days = 7 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // Activities by user type
    const activitiesByType = await Activity.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$userType',
          count: { $sum: 1 }
        }
      }
    ]);

    // Activities by activity type
    const activitiesByActivity = await Activity.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$activityType',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Total activities
    const totalActivities = await Activity.countDocuments({
      createdAt: { $gte: startDate }
    });

    // Unique users active
    const uniqueUsers = await Activity.distinct('userId', {
      createdAt: { $gte: startDate }
    });

    res.json({
      success: true,
      data: {
        totalActivities,
        uniqueUsersActive: uniqueUsers.length,
        activitiesByType,
        activitiesByActivity,
        period: `Last ${days} days`
      }
    });
  } catch (err) {
    console.error('Get activities stats error', err);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching activity statistics', 
      error: err.message 
    });
  }
});

// GET activities for a specific user
router.get('/user/:userId', protectAdmin, async (req, res) => {
  try {
    const { limit = 50, skip = 0 } = req.query;

    const activities = await Activity.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await Activity.countDocuments({ userId: req.params.userId });

    res.json({
      success: true,
      data: {
        activities,
        pagination: {
          total,
          limit: parseInt(limit),
          skip: parseInt(skip)
        }
      }
    });
  } catch (err) {
    console.error('Get user activities error', err);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching user activities', 
      error: err.message 
    });
  }
});

module.exports = router;
