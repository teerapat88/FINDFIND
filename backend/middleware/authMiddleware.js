const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
    const token = req.header('Authorization')?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    try {
        const jwtSecret = process.env.JWT_SECRET || 'default-secret-key-change-in-production';
        const decoded = jwt.verify(token, jwtSecret);
        req.user = decoded;
        next();
    } catch (error) {
        console.error('❌ JWT Verification Error:', error.message);
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Session expired. Please login again.' });
        }
        res.status(400).json({ message: 'Invalid token.' });
    }
};

const optionalAuth = (req, res, next) => {
    const token = req.header('Authorization')?.split(' ')[1];
    if (!token) {
        return next();
    }

    try {
        const jwtSecret = process.env.JWT_SECRET || 'default-secret-key-change-in-production';
        const decoded = jwt.verify(token, jwtSecret);
        req.user = decoded;
        next();
    } catch (error) {
        // Even if token is invalid, we continue as guest
        next();
    }
};

module.exports = auth;
module.exports.optionalAuth = optionalAuth;

