const express = require('express');
const {
  getRestaurants,
  getRestaurant,
  createRestaurant,
  updateRestaurant,
  getMyRestaurants,
  getPendingRestaurants,
  decideRestaurant,
  uploadRestaurantPhoto
} = require('../controllers/restaurantController');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '..', 'uploads', 'restaurants');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${file.originalname.replace(/\s+/g, '_')}`;
    cb(null, unique);
  }
});

const upload = multer({ storage });

const router = express.Router();

router.get('/', getRestaurants);
// Specific routes first to avoid being captured by the '/:id' param route
router.get('/owner/my-restaurants', protect, authorize('restaurant_owner', 'admin'), getMyRestaurants);
router.get('/pending', protect, authorize('admin'), getPendingRestaurants);
router.get('/:id', getRestaurant);

router.post('/', protect, authorize('restaurant_owner', 'admin'), createRestaurant);
router.put('/:id', protect, authorize('restaurant_owner', 'admin'), updateRestaurant);
// Upload or set restaurant photo (file upload via multipart 'image' OR set via JSON { photoURL })
router.post('/:id/photo', protect, authorize('restaurant_owner', 'admin'), upload.single('image'), uploadRestaurantPhoto);
router.put('/:id/decision', protect, authorize('admin'), decideRestaurant);

module.exports = router;