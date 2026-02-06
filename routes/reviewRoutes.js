const express = require('express');
const router = express.Router();
const { createReview, getReviewsByRestaurant, getReviewByOrder, getReviewsByRestaurantQuery } = require('../controllers/reviewController');

// Create a review
router.post('/', createReview);

// Get all reviews for a restaurant
router.get('/restaurant/:restaurantId', getReviewsByRestaurant);

// Support query-based listing: GET /api/reviews?restaurantId=<id>
router.get('/', getReviewsByRestaurantQuery);

// Get review for a specific order
router.get('/order/:orderId', getReviewByOrder);

module.exports = router;
