// routes/serviceRoutes.js
const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { protect, adminOnly } = require('../middleware/auth');

// Public routes
router.get('/', serviceController.listServices);
router.get('/:id', serviceController.getService);
router.get('/category/:categoryId', serviceController.getServicesByCategory);

// Protected admin routes - Service CRUD
router.post('/', protect, adminOnly, serviceController.createService);
router.put('/:id', protect, adminOnly, serviceController.updateService);
router.delete('/:id', protect, adminOnly, serviceController.deleteService);

// Protected admin routes - Sub-service management
router.post('/:id/subservices', protect, adminOnly, serviceController.addSubService);
router.put('/:id/subservices/:subId', protect, adminOnly, serviceController.updateSubService);
router.delete('/:id/subservices/:subId', protect, adminOnly, serviceController.deleteSubService);

module.exports = router;
