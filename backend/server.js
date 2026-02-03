const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const db = require('./config/db');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`\n📥 ${new Date().toISOString()} - ${req.method} ${req.path}`);
    if (req.body && Object.keys(req.body).length > 0) {
        console.log('   Body:', JSON.stringify(req.body, null, 2));
    }
    next();
});

// Test Route
app.get('/', (req, res) => {
    res.send('FIND FIND API is running');
});

// API Info Route
app.get('/api', (req, res) => {
    res.json({
        name: 'FIND FIND Restaurant Booking API',
        version: '1.0.0',
        status: 'running',
        endpoints: {
            auth: {
                register: 'POST /api/auth/register',
                login: 'POST /api/auth/login',
                adminLogin: 'POST /api/auth/admin/login'
            },
            restaurants: {
                getAll: 'GET /api/restaurants',
                getById: 'GET /api/restaurants/:id'
            },
            bookings: {
                create: 'POST /api/bookings',
                getMyBookings: 'GET /api/bookings/my-bookings'
            },
            test: {
                database: 'GET /api/test-db'
            }
        },
        documentation: 'See SETUP.md for more information'
    });
});

// Database test route
app.get('/api/test-db', async (req, res) => {
    try {
        // Test basic connection
        const [testRows] = await db.query('SELECT 1 as test');

        // Check if tables exist
        const [tables] = await db.query(`
            SELECT TABLE_NAME 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME IN ('users', 'restaurants', 'bookings')
        `, [process.env.DB_NAME || 'booking_restaurant']);

        // Check users table structure
        let usersCount = 0;
        try {
            const [countResult] = await db.query('SELECT COUNT(*) as count FROM users');
            usersCount = countResult[0].count;
        } catch (err) {
            // Table might not exist
        }

        res.json({
            success: true,
            message: 'Database connection successful',
            connection: testRows,
            tables: tables.map(t => t.TABLE_NAME),
            usersCount: usersCount,
            database: process.env.DB_NAME || 'booking_restaurant'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Database connection failed',
            error: error.message,
            sqlError: error.sqlMessage || null
        });
    }
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/restaurants', require('./routes/restaurantRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/coupons', require('./routes/couponRoutes'));

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 API URL: http://localhost:${PORT}/api`);
});
