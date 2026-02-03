const db = require('../config/db');

async function updateSchemaForApproval() {
    try {
        console.log('🚀 Updating schema for Shop Admin approval flow...');

        // 1. Add status to users
        const [userCols] = await db.query(`
            SELECT COLUMN_NAME 
            FROM information_schema.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'users' 
            AND COLUMN_NAME = 'status'
        `);

        if (userCols.length === 0) {
            await db.query(`
                ALTER TABLE users 
                ADD COLUMN status ENUM('pending', 'active', 'suspended') DEFAULT 'active';
            `);
            console.log('✅ Column "status" added to "users".');
        }

        // 2. Add status to restaurants
        const [resCols] = await db.query(`
            SELECT COLUMN_NAME 
            FROM information_schema.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'restaurants' 
            AND COLUMN_NAME = 'status'
        `);

        if (resCols.length === 0) {
            await db.query(`
                ALTER TABLE restaurants 
                ADD COLUMN status ENUM('pending', 'active', 'inactive') DEFAULT 'active';
            `);
            console.log('✅ Column "status" added to "restaurants".');
        }

        console.log('🎉 Schema update completed!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error updating schema:', error);
        process.exit(1);
    }
}

updateSchemaForApproval();
