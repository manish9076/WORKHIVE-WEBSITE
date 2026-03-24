// routes/reviewRoutes.js
const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { protect, adminOnly, protectWorkSeeker } = require('../middleware/auth');

// User routes
router.post('/', protect, reviewController.createReview);
router.post('/booking/:bookingId', protect, reviewController.createReviewByBookingId);
router.get('/my-reviews', protect, reviewController.getMyReviews);

// Work seeker routes
router.put('/:reviewId/respond', protectWorkSeeker, reviewController.respondToReview);

// Public routes
router.get('/workseeker/:workSeekerId', reviewController.getWorkSeekerReviews);

// Admin routes
router.delete('/:reviewId', protect, adminOnly, reviewController.deleteReview);

module.exports = router;
