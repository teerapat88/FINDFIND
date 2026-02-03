const mysql = require('mysql2/promise');
require('dotenv').config();

async function seed() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT || 3306
    });

    console.log('Connected to database.');

    try {
        // Get all restaurants
        const [restaurants] = await connection.query('SELECT id FROM restaurants');

        if (restaurants.length === 0) {
            console.log('No restaurants found to seed memberships.');
            return;
        }

        console.log(`Found ${restaurants.length} restaurants. Seeding memberships...`);

        const months = 6; // Seed for last 6 months
        const amountPerRestaurant = 9999;

        for (const res of restaurants) {
            // Pick a random month in the last 6 months
            const randomMonthAgo = Math.floor(Math.random() * months);
            const date = new Date();
            date.setMonth(date.getMonth() - randomMonthAgo);

            const paymentDate = date.toISOString().slice(0, 19).replace('T', ' ');
            const expiryDate = new Date(date);
            expiryDate.setFullYear(expiryDate.getFullYear() + 1);
            const expiryDateStr = expiryDate.toISOString().slice(0, 10);

            // Insert into memberships
            await connection.query(
                'INSERT INTO memberships (restaurant_id, amount, payment_status, payment_date, expiry_date, transaction_ref) VALUES (?, ?, ?, ?, ?, ?)',
                [res.id, amountPerRestaurant, 'completed', paymentDate, expiryDateStr, `TXN-${Math.random().toString(36).substr(2, 9).toUpperCase()}`]
            );

            // Update restaurant status
            await connection.query(
                'UPDATE restaurants SET membership_status = "active", membership_expiry = ? WHERE id = ?',
                [expiryDateStr, res.id]
            );
        }

        console.log('Seeding completed successfully.');
    } catch (error) {
        console.error('Seeding failed:', error);
    } finally {
        await connection.end();
    }
}

seed();
