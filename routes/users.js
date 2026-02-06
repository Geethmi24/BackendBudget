const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user profile',
      error: error.message
    });
  }
});

// @desc    Update user profile (supports name, email, password, phone, location)
// @route   PUT /api/users/profile
// @access  Private
router.put('/profile', protect, async (req, res) => {
  try {
    const { fullName, phoneNumber, location, email, password } = req.body;

    // load current user (include password for possible replace)
    let user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // If email change requested, ensure uniqueness
    if (email && email !== user.email) {
      const exists = await User.findOne({ email });
      if (exists) return res.status(400).json({ success: false, message: 'Email already in use' });
      user.email = email;
    }

    if (fullName) user.fullName = fullName;
    if (phoneNumber) user.phoneNumber = phoneNumber;
    if (location) user.location = location;
    if (password) user.password = password; // will be hashed in pre-save hook

    await user.save();

    // If user changed name, propagate to restaurants owned by this user
    try {
      const Restaurant = require('../models/Restaurant');
      if (fullName) {
        await Restaurant.updateMany({ owner: user._id }, { ownerName: user.fullName });
      }
    } catch (err) {
      console.error('Failed to update restaurants ownerName after user update', err);
    }

    const safeUser = user.toObject();
    delete safeUser.password;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: safeUser
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
      error: error.message
    });
  }
});

// @desc    Add meal to favorites
// @route   POST /api/users/favorites/:mealId
// @access  Private
router.post('/favorites/:mealId', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (user.favorites.includes(req.params.mealId)) {
      return res.status(400).json({
        success: false,
        message: 'Meal already in favorites'
      });
    }

    user.favorites.push(req.params.mealId);
    await user.save();

    res.json({
      success: true,
      message: 'Meal added to favorites',
      data: user.favorites
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding to favorites',
      error: error.message
    });
  }
});

// @desc    Remove meal from favorites
// @route   DELETE /api/users/favorites/:mealId
// @access  Private
router.delete('/favorites/:mealId', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    user.favorites = user.favorites.filter(
      fav => fav.toString() !== req.params.mealId
    );
    
    await user.save();

    res.json({
      success: true,
      message: 'Meal removed from favorites',
      data: user.favorites
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing from favorites',
      error: error.message
    });
  }
});

// @desc    Get user favorites
// @route   GET /api/users/favorites
// @access  Private
router.get('/favorites', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('favorites');
    
    res.json({
      success: true,
      data: user.favorites
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching favorites',
      error: error.message
    });
  }
});

module.exports = router;