const express = require('express');
const router = express.Router();
const { createReview, getReviewsByRestaurant } = require('../controllers/reviewController');

router.post('/', createReview);
router.get('/restaurant/:restaurantId', getReviewsByRestaurant);

// check if an order already has a review
router.get('/order/:orderId', require('../controllers/reviewController').getReviewByOrder);

// reviews for owner (all restaurants)
router.get('/owner/:ownerId', require('../controllers/reviewController').getReviewsByOwner);

module.exports = router;
