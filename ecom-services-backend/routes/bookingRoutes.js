// routes/bookingRoutes.js
const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { protect, adminOnly } = require('../middleware/auth');

// User routes
router.post('/', protect, bookingController.createBooking);
router.get('/', protect, bookingController.listUserBookings);
router.get('/:id', protect, bookingController.getBooking);
router.put('/:id/cancel', protect, bookingController.cancelBooking);

// Work Seeker routes
router.post('/:id/start', protect, bookingController.startJob);

// Admin routes
router.get('/admin/all', protect, adminOnly, bookingController.getAllBookings);
router.get('/admin/stats', protect, adminOnly, bookingController.getBookingStats);
router.put('/admin/:id', protect, adminOnly, bookingController.updateBookingStatus);

module.exports = router;
