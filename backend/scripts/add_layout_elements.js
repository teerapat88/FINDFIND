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
        // Create layout_elements table
        console.log('Creating layout_elements table...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS restaurant_layout_elements (
                id INT AUTO_INCREMENT PRIMARY KEY,
                restaurant_id INT NOT NULL,
                type ENUM('entrance', 'counter', 'toilet', 'stage', 'walkway', 'wall_inner', 'wall_outer', 'text', 'zone_indoor', 'zone_outdoor') NOT NULL,
                x_pos INT NOT NULL,
                y_pos INT NOT NULL,
                label VARCHAR(100),
                width INT DEFAULT 1,
                height INT DEFAULT 1,
                FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        // Add category to restaurants if not exists
        console.log('Adding category to restaurants...');
        const [columns] = await connection.query('SHOW COLUMNS FROM restaurants');
        const hasCategory = columns.some(col => col.Field === 'category');
        if (!hasCategory) {
            await connection.query("ALTER TABLE restaurants ADD COLUMN category VARCHAR(50) DEFAULT 'general'");
        }

        console.log('Migration completed successfully.');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await connection.end();
    }
}

migrate();
