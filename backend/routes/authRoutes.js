const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middleware/authMiddleware');

// Logging middleware for auth routes
router.use((req, res, next) => {
    console.log(`\n🔐 Auth Route: ${req.method} ${req.path}`);
    next();
});

router.post('/register', authController.register);
router.post('/register-shop-admin', authController.registerShopAdmin);
router.post('/login', authController.login);
router.get('/me', auth, authController.getMe);

module.exports = router;
