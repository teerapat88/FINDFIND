const db = require('../config/db');

async function fixUserTable() {
    try {
        console.log('🚀 Checking users table structure...');

        // 1. Add restaurant_id column if not exists
        const [usersColumns] = await db.query(`
            SELECT COLUMN_NAME 
            FROM information_schema.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'users' 
            AND COLUMN_NAME = 'restaurant_id'
        `);

        if (usersColumns.length === 0) {
            console.log('➕ Adding restaurant_id column to users table...');
            await db.query(`
                ALTER TABLE users 
                ADD COLUMN restaurant_id INT,
                ADD FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE SET NULL;
            `);
            console.log('✅ restaurant_id column added.');
        } else {
            console.log('ℹ️ restaurant_id column already exists.');
        }

        // 2. Modify role column to include restaurant_admin if needed
        // ENUM might need to be updated
        console.log('🔄 Updating role ENUM to include restaurant_admin...');
        // Note: In MySQL, you can't easily check ENUM values without parsing the column definition.
        // We can just run the ALTER TABLE to be sure.
        await db.query(`
            ALTER TABLE users 
            MODIFY COLUMN role ENUM('user', 'admin', 'restaurant_admin') DEFAULT 'user';
        `);
        console.log('✅ role ENUM updated.');

        // 3. Make sure 'all' route works in bookingController by checking bookingRoutes

        console.log('🎉 Database fix completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Database fix failed:', error);
        process.exit(1);
    }
}

fixUserTable();
