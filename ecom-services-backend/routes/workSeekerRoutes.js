// routes/workSeekerRoutes.js
const express = require('express');
const router = express.Router();
const workSeekerController = require('../controllers/workSeekerController');
const { protect, adminOnly, protectWorkSeeker, optionalAuth } = require('../middleware/auth');

// Public routes
router.post('/register', optionalAuth, workSeekerController.register);
router.post('/login', workSeekerController.login);
router.get('/:id/public', workSeekerController.getPublicProfile);

// Work seeker protected routes
router.get('/profile', protectWorkSeeker, workSeekerController.getProfile);
router.put('/profile', protectWorkSeeker, workSeekerController.updateProfile);
router.get('/jobs', protectWorkSeeker, workSeekerController.getMyJobs);
router.get('/jobs/:id', protectWorkSeeker, workSeekerController.getJobDetails);
router.put('/jobs/:id/accept', protectWorkSeeker, workSeekerController.acceptJob);
router.put('/jobs/:id/start', protectWorkSeeker, workSeekerController.startJob);
router.put('/jobs/:id/complete', protectWorkSeeker, workSeekerController.completeJob);
router.get('/stats', protectWorkSeeker, workSeekerController.getMyStats);
router.get('/reviews', protectWorkSeeker, workSeekerController.getMyReviews);

// Admin routes
router.get('/admin/all', protect, adminOnly, workSeekerController.getAllWorkSeekers);
router.get('/admin/:id', protect, adminOnly, workSeekerController.getWorkSeekerById);
router.put('/admin/:id/verify', protect, adminOnly, workSeekerController.verifyWorkSeeker);
router.put('/admin/:id/reject', protect, adminOnly, workSeekerController.rejectWorkSeeker);
router.put('/admin/:id/suspend', protect, adminOnly, workSeekerController.suspendWorkSeeker);
router.delete('/admin/:id', protect, adminOnly, workSeekerController.deleteWorkSeeker);

// Assignment routes (admin)
router.get('/booking/:bookingId/available', protect, adminOnly, workSeekerController.getAvailableForBooking);
router.put('/booking/:bookingId/assign', protect, adminOnly, workSeekerController.assignToBooking);
router.put('/booking/:bookingId/unassign', protect, adminOnly, workSeekerController.unassignFromBooking);

module.exports = router;
