const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT || 3306
    });

    console.log('Connected to database.');

    try {
        // Add membership columns to restaurants table
        console.log('Updating restaurants table...');
        await connection.query(`
            ALTER TABLE restaurants 
            ADD COLUMN IF NOT EXISTS membership_status ENUM('none', 'active', 'expired') DEFAULT 'none',
            ADD COLUMN IF NOT EXISTS membership_expiry DATE DEFAULT NULL,
            ADD COLUMN IF NOT EXISTS membership_type VARCHAR(50) DEFAULT 'yearly'
        `);

        // Create memberships table
        console.log('Creating memberships table...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS memberships (
                id INT AUTO_INCREMENT PRIMARY KEY,
                restaurant_id INT NOT NULL,
                amount DECIMAL(10, 2) NOT NULL,
                payment_status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
                payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                expiry_date DATE NOT NULL,
                transaction_ref VARCHAR(255),
                FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        console.log('Migration completed successfully.');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await connection.end();
    }
}

migrate();
