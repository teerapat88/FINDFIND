const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const restaurantController = require('../controllers/restaurantController');
const auth = require('../middleware/authMiddleware');

router.post('/', auth, bookingController.createBooking);
router.get('/', auth, bookingController.getAllBookings); // Added for Admin/Shop Admin
router.get('/my-bookings', auth, bookingController.getUserBookings);
router.get('/:id', auth, bookingController.getBookingById);
router.delete('/:id', auth, bookingController.cancelBooking);

// Admin routes
router.get('/admin/stats', auth, bookingController.getAllBookings); // Fallback or test
router.get('/admin/dashboard-stats', auth, restaurantController.getDashboardStats);
router.put('/:id/status', auth, bookingController.updateBookingStatus);

module.exports = router;

