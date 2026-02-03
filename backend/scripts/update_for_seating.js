const db = require('../config/db');

async function initSeating() {
    try {
        console.log('🚀 Starting Seating Feature Initialization...');

        // 1. Create restaurant_tables table
        await db.query(`
            CREATE TABLE IF NOT EXISTS restaurant_tables (
                id INT AUTO_INCREMENT PRIMARY KEY,
                restaurant_id INT NOT NULL,
                table_number VARCHAR(10) NOT NULL,
                x_pos INT NOT NULL, -- Grid X position (0-10)
                y_pos INT NOT NULL, -- Grid Y position (0-10)
                capacity INT DEFAULT 2,
                type ENUM('standard', 'window', 'vip', 'outdoor') DEFAULT 'standard',
                FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
                INDEX idx_restaurant_id (restaurant_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('✅ Table "restaurant_tables" created.');

        // 2. Update bookings table to include table_id
        // First check if column exists
        const [columns] = await db.query(`
            SELECT COLUMN_NAME 
            FROM information_schema.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'bookings' 
            AND COLUMN_NAME = 'table_id'
        `);

        if (columns.length === 0) {
            await db.query(`
                ALTER TABLE bookings 
                ADD COLUMN table_id INT,
                ADD FOREIGN KEY (table_id) REFERENCES restaurant_tables(id) ON DELETE SET NULL;
            `);
            console.log('✅ Column "table_id" added to "bookings".');
        } else {
            console.log('ℹ️ Column "table_id" already exists in "bookings".');
        }

        // 3. Seed some tables for existing restaurants
        const [restaurants] = await db.query('SELECT id FROM restaurants');

        for (const restaurant of restaurants) {
            const resId = restaurant.id;

            // Delete existing tables for this restaurant to avoid duplicates during testing
            await db.query('DELETE FROM restaurant_tables WHERE restaurant_id = ?', [resId]);

            // Create a 5x5 grid layout for each restaurant (simplified)
            // We'll add about 8-10 tables per restaurant
            const tables = [
                { num: 'T1', x: 1, y: 1, cap: 2, type: 'standard' },
                { num: 'T2', x: 1, y: 3, cap: 2, type: 'standard' },
                { num: 'T3', x: 1, y: 5, cap: 4, type: 'standard' },
                { num: 'W1', x: 4, y: 1, cap: 2, type: 'window' },
                { num: 'W2', x: 4, y: 3, cap: 2, type: 'window' },
                { num: 'V1', x: 3, y: 5, cap: 6, type: 'vip' },
                { num: 'O1', x: 5, y: 1, cap: 4, type: 'outdoor' },
                { num: 'O2', x: 5, y: 3, cap: 4, type: 'outdoor' },
            ];

            for (const t of tables) {
                await db.query(
                    'INSERT INTO restaurant_tables (restaurant_id, table_number, x_pos, y_pos, capacity, type) VALUES (?, ?, ?, ?, ?, ?)',
                    [resId, t.num, t.x, t.y, t.cap, t.type]
                );
            }
            console.log(`✅ Seeded ${tables.length} tables for Restaurant ID: ${resId}`);
        }

        console.log('🎉 Seating initialization completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Initialization failed:', error);
        process.exit(1);
    }
}

initSeating();
