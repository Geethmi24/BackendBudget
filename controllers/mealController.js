const Meal = require('../models/Meal');
const Restaurant = require('../models/Restaurant');

// @desc    Get meals with budget filter
// @route   GET /api/meals
// @access  Public
const getMeals = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      maxPrice,
      minPrice = 0,
      category,
      restaurant,
      search,
      dietary,
      sortBy = 'price',
      sortOrder = 'asc'
    } = req.query;

    // Build filter object
    const filter = { isAvailable: true };
    
    // Price filter
    filter.price = { $gte: parseInt(minPrice) };
    if (maxPrice) {
      filter.price.$lte = parseInt(maxPrice);
    }
    
    if (category) {
      filter.category = category;
    }
    
    if (restaurant) {
      filter.restaurant = restaurant;
    }
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Dietary filters
    if (dietary) {
      const dietaryFilters = dietary.split(',');
      dietaryFilters.forEach(filterType => {
        switch(filterType) {
          case 'vegetarian':
            filter['dietaryInfo.isVegetarian'] = true;
            break;
          case 'vegan':
            filter['dietaryInfo.isVegan'] = true;
            break;
          case 'glutenFree':
            filter['dietaryInfo.isGlutenFree'] = true;
            break;
        }
      });
    }

    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const meals = await Meal.find(filter)
      .populate('restaurant', 'name location images rating')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Meal.countDocuments(filter);

    res.json({
      success: true,
      data: meals,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get meals error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching meals',
      error: error.message
    });
  }
};

// @desc    Get meals by budget
// @route   GET /api/meals/budget/:budget
// @access  Public
const getMealsByBudget = async (req, res) => {
  try {
    const { budget } = req.params;
    const { page = 1, limit = 12 } = req.query;

    const meals = await Meal.find({
      isAvailable: true,
      price: { $lte: parseInt(budget) }
    })
    .populate('restaurant', 'name location images rating openingHours')
    .sort({ price: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const total = await Meal.countDocuments({
      isAvailable: true,
      price: { $lte: parseInt(budget) }
    });

    res.json({
      success: true,
      data: meals,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get meals by budget error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching meals by budget',
      error: error.message
    });
  }
};

// @desc    Get single meal
// @route   GET /api/meals/:id
// @access  Public
const getMeal = async (req, res) => {
  try {
    const meal = await Meal.findById(req.params.id)
      .populate('restaurant');

    if (!meal) {
      return res.status(404).json({
        success: false,
        message: 'Meal not found'
      });
    }

    res.json({
      success: true,
      data: meal
    });
  } catch (error) {
    console.error('Get meal error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching meal',
      error: error.message
    });
  }
};

// @desc    Create meal
// @route   POST /api/meals
// @access  Private (Restaurant Owner)
const createMeal = async (req, res) => {
  try {
    // Check if user owns the restaurant
    const restaurant = await Restaurant.findById(req.body.restaurant);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (restaurant.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add meals to this restaurant'
      });
    }

    const meal = await Meal.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Meal created successfully',
      data: meal
    });
  } catch (error) {
    console.error('Create meal error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating meal',
      error: error.message
    });
  }
};

// @desc    Update meal
// @route   PUT /api/meals/:id
// @access  Private (Restaurant Owner)
const updateMeal = async (req, res) => {
  try {
    const meal = await Meal.findById(req.params.id).populate('restaurant');

    if (!meal) {
      return res.status(404).json({
        success: false,
        message: 'Meal not found'
      });
    }

    // Check ownership
    if (meal.restaurant.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this meal'
      });
    }

    const updatedMeal = await Meal.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Meal updated successfully',
      data: updatedMeal
    });
  } catch (error) {
    console.error('Update meal error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating meal',
      error: error.message
    });
  }
};

// @desc    Get meal categories
// @route   GET /api/meals/categories
// @access  Public
const getMealCategories = async (req, res) => {
  try {
    const categories = await Meal.distinct('category', { isAvailable: true });
    
    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories',
      error: error.message
    });
  }
};

module.exports = {
  getMeals,
  getMealsByBudget,
  getMeal,
  createMeal,
  updateMeal,
  getMealCategories
};