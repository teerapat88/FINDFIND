const express = require('express');
const router = express.Router();
const couponController = require('../controllers/couponController');
const auth = require('../middleware/authMiddleware');

router.post('/validate', auth, couponController.validateCoupon);

module.exports = router;
