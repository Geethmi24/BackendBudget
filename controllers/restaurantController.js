const Restaurant = require('../models/Restaurant');
const Meal = require('../models/Meal');
const Notification = require('../models/Notification');

// @desc    Get all restaurants
// @route   GET /api/restaurants
// @access  Public
const getRestaurants = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      cuisine,
      priceRange,
      search,
      sortBy = 'rating.average',
      sortOrder = 'desc'
    } = req.query;

    // Build filter object
    const filter = { isActive: true };
    
    if (cuisine) {
      filter.cuisineType = { $in: cuisine.split(',') };
    }
    
    if (priceRange) {
      filter.priceRange = priceRange;
    }
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const restaurants = await Restaurant.find(filter)
      .populate('owner', 'fullName email')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Restaurant.countDocuments(filter);

    res.json({
      success: true,
      data: restaurants,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get restaurants error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurants',
      error: error.message
    });
  }
};

// @desc    Get single restaurant
// @route   GET /api/restaurants/:id
// @access  Public
const getRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id)
      .populate('owner', 'fullName email phoneNumber');

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    // Get restaurant meals
    const meals = await Meal.find({ 
      restaurant: req.params.id,
      isAvailable: true 
    });

    res.json({
      success: true,
      data: {
        restaurant,
        meals
      }
    });
  } catch (error) {
    console.error('Get restaurant error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurant',
      error: error.message
    });
  }
};

// @desc    Create restaurant
// @route   POST /api/restaurants
// @access  Private (Restaurant Owner)
const createRestaurant = async (req, res) => {
  try {
    const restaurantData = {
      ...req.body,
      owner: req.user._id
    };

    // Also save the human-readable owner name on the restaurant document
    if (req.user && (req.user.fullName || req.user.name)) {
      restaurantData.ownerName = req.user.fullName || req.user.name;
    }

    // Mark new restaurants active immediately so they appear on the public listing
    // (previously required admin approval; changed to match UX requirement)
    restaurantData.approvalStatus = 'approved';
    restaurantData.isActive = true;

      // Normalize a plain `location` string for easier UI consumption.
      // Accept either `req.body.location` or `req.body.address.street` from frontend.
      restaurantData.location = req.body.location || (req.body.address && req.body.address.street) || restaurantData.location || '';

    if (!restaurantData.name || restaurantData.name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Restaurant name is required' });
    }

    const restaurant = await Restaurant.create(restaurantData);

      // Create an admin notification for new restaurant request
      try {
      // include the saved restaurant details (except images) in the notification payload
      const restObj = restaurant.toObject ? restaurant.toObject() : restaurant;
      // strip potential large or sensitive fields if present
      if (restObj.images) delete restObj.images;
      await Notification.create({
        role: 'admin',
        type: 'restaurant_request',
        message: `New restaurant request: ${restaurant.name} by ${restaurantData.ownerName || ''}`,
        data: {
          restaurant: restObj
        }
      });
      } catch (notifErr) {
        console.error('Failed to create admin notification:', notifErr);
      }

    res.status(201).json({
      success: true,
      message: 'Restaurant created successfully',
      data: restaurant
    });
  } catch (error) {
    console.error('Create restaurant error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating restaurant',
      error: error.message
    });
  }
};

// @desc    Update restaurant
// @route   PUT /api/restaurants/:id
// @access  Private (Restaurant Owner)
const updateRestaurant = async (req, res) => {
  try {
    let restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    // Check ownership
    if (restaurant.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this restaurant'
      });
    }

    // Normalize incoming update payload and preserve desired shape
    const updateBody = { ...req.body };
    updateBody.location = req.body.location || (req.body.address && req.body.address.street) || (updateBody.location || '');

    restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      updateBody,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Restaurant updated successfully',
      data: restaurant
    });
  } catch (error) {
    console.error('Update restaurant error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating restaurant',
      error: error.message
    });
  }
};

// @desc    Get restaurants by owner
// @route   GET /api/restaurants/owner/my-restaurants
// @access  Private (Restaurant Owner)
const getMyRestaurants = async (req, res) => {
  try {
    const restaurants = await Restaurant.find({ owner: req.user._id })
      .populate('owner', 'fullName email');

    res.json({
      success: true,
      data: restaurants
    });
  } catch (error) {
    console.error('Get my restaurants error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurants',
      error: error.message
    });
  }
};

// @desc    Get pending restaurants (for admin review)
// @route   GET /api/restaurants/pending
// @access  Private (Admin)
const getPendingRestaurants = async (req, res) => {
  try {
    const restaurants = await Restaurant.find({ approvalStatus: 'pending' })
      .populate('owner', 'fullName email');

    res.json({ success: true, data: restaurants });
  } catch (error) {
    console.error('Get pending restaurants error:', error);
    res.status(500).json({ success: false, message: 'Error fetching pending restaurants', error: error.message });
  }
};

// @desc    Admin decide on a restaurant (approve/reject)
// @route   PUT /api/restaurants/:id/decision
// @access  Private (Admin)
const decideRestaurant = async (req, res) => {
  try {
    const { status, adminMessage } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    restaurant.approvalStatus = status;
    restaurant.adminMessage = adminMessage || '';
    // Activate only if approved
    if (status === 'approved') {
      restaurant.isActive = true;
    } else if (status === 'rejected') {
      restaurant.isActive = false;
    }

    await restaurant.save();

    // Create a notification for the restaurant owner about the decision
    try {
      const ownerId = restaurant.owner;
      await Notification.create({
        recipient: ownerId,
        role: 'restaurant_owner',
        type: 'restaurant_decision',
        message: `Your restaurant \"${restaurant.name}\" has been ${status}`,
        data: { restaurantId: restaurant._id, status, adminMessage }
      });
    } catch (notifErr) {
      console.error('Failed to create owner notification:', notifErr);
    }

    res.json({ success: true, message: `Restaurant ${status}`, data: restaurant });
  } catch (error) {
    console.error('Decide restaurant error:', error);
    res.status(500).json({ success: false, message: 'Error updating restaurant decision', error: error.message });
  }
};

// @desc    Upload or set restaurant photo (file upload or URL)
// @route   POST /api/restaurants/:id/photo
// @access  Private (Restaurant Owner)
const uploadRestaurantPhoto = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found' });

    // Check ownership
    if (restaurant.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this restaurant photo' });
    }

    // If a direct URL is provided in body, use it
    if (req.body && req.body.photoURL) {
      restaurant.photoURL = req.body.photoURL;
      // also keep in images array for compatibility
      if (!Array.isArray(restaurant.images)) restaurant.images = [];
      if (restaurant.photoURL) restaurant.images.unshift(restaurant.photoURL);
      await restaurant.save();
      return res.json({ success: true, message: 'Photo URL saved', data: restaurant });
    }

    // Otherwise expect a file from multer
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file or URL provided' });
    }

    const filePath = `/uploads/restaurants/${req.file.filename}`;
    const fullUrl = `${req.protocol}://${req.get('host')}${filePath}`;

    restaurant.photoURL = fullUrl;
    if (!Array.isArray(restaurant.images)) restaurant.images = [];
    restaurant.images.unshift(fullUrl);

    await restaurant.save();

    res.json({ success: true, message: 'Image uploaded', data: restaurant });
  } catch (err) {
    console.error('Upload restaurant photo error:', err);
    res.status(500).json({ success: false, message: 'Error uploading photo', error: err.message });
  }
};

module.exports = {
  getRestaurants,
  getRestaurant,
  createRestaurant,
  updateRestaurant,
  getMyRestaurants,
  getPendingRestaurants,
  decideRestaurant,
  uploadRestaurantPhoto
};