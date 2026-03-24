// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', protect, authController.logout);

// Admin routes for user management
router.get('/users', protect, adminOnly, authController.getAllUsers);
router.get('/users/stats', protect, adminOnly, authController.getUserStats);
router.delete('/users/:id', protect, adminOnly, authController.deleteUser);
router.put('/users/:id/role', protect, adminOnly, authController.updateUserRole);

module.exports = router;
