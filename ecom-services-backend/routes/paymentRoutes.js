// routes/paymentRoutes.js
const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { protect, adminOnly } = require('../middleware/auth');

// User routes
router.post('/initiate', protect, paymentController.initiatePayment);
router.post('/retry', protect, paymentController.retryPayment);
router.get('/status/:merchantOrderId', protect, paymentController.checkPaymentStatus);
router.get('/booking/:bookingId', protect, paymentController.getBookingPayments);
router.get('/user', protect, paymentController.getUserPayments);
router.get('/:id', protect, paymentController.getPaymentById);

// Admin routes
router.get('/admin/all', protect, adminOnly, paymentController.getAllPayments);
router.get('/admin/stats', protect, adminOnly, paymentController.getPaymentStats);

// Webhook (no auth - PhonePe server-to-server callback)
router.post('/webhook', paymentController.handleWebhook);

module.exports = router;
