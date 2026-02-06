const express = require('express');
const {
  getMeals,
  getMealsByBudget,
  getMeal,
  createMeal,
  updateMeal,
  getMealCategories
} = require('../controllers/mealController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', getMeals);
router.get('/budget/:budget', getMealsByBudget);
router.get('/categories', getMealCategories);
router.get('/:id', getMeal);

router.post('/', protect, authorize('restaurant_owner', 'admin'), createMeal);
router.put('/:id', protect, authorize('restaurant_owner', 'admin'), updateMeal);

module.exports = router;