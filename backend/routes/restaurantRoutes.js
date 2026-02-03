const express = require('express');
const router = express.Router();
const restaurantController = require('../controllers/restaurantController');
const auth = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Test route
router.get('/debug/test', (req, res) => res.json({ message: 'Restaurant routes are working' }));

// Public routes
router.get('/', auth.optionalAuth, restaurantController.getAllRestaurants);
router.get('/popularity', restaurantController.getPopularRestaurants);
router.get('/:id/tables', restaurantController.getRestaurantTables);
router.get('/:id', restaurantController.getRestaurantById);

// Admin routes (protected)
// In a real app, check for admin role in middleware
router.post('/', auth, upload.fields([{ name: 'image', maxCount: 1 }, { name: 'gallery', maxCount: 10 }]), restaurantController.createRestaurant);
router.put('/:id', auth, upload.fields([{ name: 'image', maxCount: 1 }, { name: 'gallery', maxCount: 10 }]), restaurantController.updateRestaurant);
router.delete('/:id', auth, restaurantController.deleteRestaurant);

// Table management routes
router.post('/:id/tables', auth, restaurantController.createTable);
router.put('/:id/tables/:tableId', auth, restaurantController.updateTable);
router.delete('/:id/tables/:tableId', auth, restaurantController.deleteTable);

// Layout management routes
router.post('/:id/layout', auth, restaurantController.createLayoutElement);
router.delete('/layout/:elementId', auth, restaurantController.deleteLayoutElement);

// Membership routes

// Membership routes
router.get('/admin/revenue', auth, restaurantController.getSystemRevenue);
router.post('/pay-membership', auth, restaurantController.payMembership);

module.exports = router;
