// routes/agentRoutes.js
const express = require('express');
const router = express.Router();
const agentController = require('../controllers/agentController');
const { protect, adminOnly } = require('../middleware/auth');

// Public routes (Registration)
router.get('/validate-invite/:token', agentController.validateInvitation);
router.post('/register', agentController.registerAgent);

// Protected routes (Agent)
router.get('/stats', protect, agentController.getAgentStats);
router.get('/dashboard', protect, agentController.getAgentStats);
router.get('/profile', protect, agentController.getProfile);
router.put('/profile', protect, agentController.updateProfile);
router.get('/providers', protect, agentController.getMyProviders);
router.get('/providers/:id', protect, agentController.getProviderDetails);

// Agent Booking Management
router.get('/bookings', protect, agentController.getAgentBookings);
router.get('/available-providers', protect, agentController.getAvailableProviders);
router.post('/bookings/:bookingId/assign', protect, agentController.assignBooking);
router.put('/bookings/:bookingId/reassign', protect, agentController.reassignBooking);

// Admin routes
router.post('/invite', protect, adminOnly, agentController.generateInviteLink);
router.get('/list', protect, adminOnly, agentController.listAgents);
router.delete('/:id', protect, adminOnly, agentController.removeAgent);
router.patch('/:id/restore', protect, adminOnly, agentController.restoreAgent);

module.exports = router;
