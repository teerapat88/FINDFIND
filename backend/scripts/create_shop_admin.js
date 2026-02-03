const db = require('../config/db');
const bcrypt = require('bcryptjs');

async function createRestaurantAdmin() {
    try {
        console.log('🚀 Creating Restaurant Admin...');

        // 1. Get first restaurant ID
        const [restaurants] = await db.query('SELECT id, name FROM restaurants LIMIT 1');
        if (restaurants.length === 0) {
            console.log('❌ No restaurants found. Please add a restaurant first.');
            process.exit(1);
        }
        const resId = restaurants[0].id;
        const resName = restaurants[0].name;

        // 2. Data for restaurant admin
        const adminData = {
            username: 'shopadmin',
            email: 'shop@example.com',
            password: 'shop123',
            phone: '0987654321',
            role: 'restaurant_admin',
            restaurant_id: resId
        };

        const hashedPassword = await bcrypt.hash(adminData.password, 10);

        // 3. Insert or update
        const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [adminData.email]);

        if (existing.length > 0) {
            await db.query(
                'UPDATE users SET password = ?, role = ?, restaurant_id = ? WHERE email = ?',
                [hashedPassword, adminData.role, adminData.restaurant_id, adminData.email]
            );
            console.log(`✅ Updated existing user to Restaurant Admin for: ${resName}`);
        } else {
            await db.query(
                'INSERT INTO users (username, email, password, phone, role, restaurant_id) VALUES (?, ?, ?, ?, ?, ?)',
                [adminData.username, adminData.email, hashedPassword, adminData.phone, adminData.role, adminData.restaurant_id]
            );
            console.log(`✅ Created new Restaurant Admin for: ${resName}`);
        }

        console.log('\n========================================');
        console.log('Shop Admin Login:');
        console.log('Email:    ' + adminData.email);
        console.log('Password: ' + adminData.password);
        console.log('Restaurant: ' + resName + ' (ID: ' + resId + ')');
        console.log('========================================');

        process.exit(0);
    } catch (error) {
        console.error('❌ Failed:', error);
        process.exit(1);
    }
}

createRestaurantAdmin();
