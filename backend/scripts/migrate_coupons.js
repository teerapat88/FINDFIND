const db = require('../config/db');

async function migrate() {
    try {
        console.log('🚀 Starting coupon migration...');

        // 1. Create coupons table
        await db.query(`
            CREATE TABLE IF NOT EXISTS coupons (
                id INT AUTO_INCREMENT PRIMARY KEY,
                restaurant_id INT DEFAULT NULL,
                code VARCHAR(50) NOT NULL UNIQUE,
                discount_value DECIMAL(10, 2) NOT NULL,
                discount_type ENUM('fixed', 'percent') DEFAULT 'fixed',
                expiry_date DATE DEFAULT NULL,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
            )
        `);
        console.log('✅ Created "coupons" table');

        // 2. Add columns to bookings table
        const [columns] = await db.query('SHOW COLUMNS FROM bookings');
        const columnNames = columns.map(c => c.Field);

        if (!columnNames.includes('coupon_id')) {
            await db.query('ALTER TABLE bookings ADD COLUMN coupon_id INT DEFAULT NULL');
            await db.query('ALTER TABLE bookings ADD FOREIGN KEY (coupon_id) REFERENCES coupons(id)');
            console.log('✅ Added "coupon_id" to "bookings"');
        }

        if (!columnNames.includes('discount_amount')) {
            await db.query('ALTER TABLE bookings ADD COLUMN discount_amount DECIMAL(10, 2) DEFAULT 0');
            console.log('✅ Added "discount_amount" to "bookings"');
        }

        // 3. Insert some sample coupons
        const [existingCoupons] = await db.query('SELECT COUNT(*) as count FROM coupons');
        if (existingCoupons[0].count === 0) {
            await db.query(`
                INSERT INTO coupons (code, discount_value, discount_type) 
                VALUES 
                ('WELCOME10', 10.00, 'percent'),
                ('SAVE50', 50.00, 'fixed')
            `);
            console.log('✅ Inserted sample coupons');
        }

        console.log('🎉 Migration completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
}

migrate();
