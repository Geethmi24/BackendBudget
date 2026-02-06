const express = require('express');
const { getMenus, getMenu, createMenu, updateMenu, deleteMenu, getLocationsByBudget, getMenusPublic } = require('../controllers/menuController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, getMenus);
// Public menus view (restaurant & maxPrice filters)
router.get('/public', getMenusPublic);
// Public endpoint to fetch restaurant locations that have menu items <= budget
router.get('/locations/budget/:budget', getLocationsByBudget);
router.get('/:id', protect, getMenu);

// Only restaurant_owner or admin can create/update/delete menus
router.post('/', protect, authorize('restaurant_owner', 'admin'), createMenu);
router.put('/:id', protect, authorize('restaurant_owner', 'admin'), updateMenu);
router.delete('/:id', protect, authorize('restaurant_owner', 'admin'), deleteMenu);

module.exports = router;
