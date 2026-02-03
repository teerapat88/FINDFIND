const db = require('../config/db');

async function updateTablesEnum() {
    try {
        console.log('🚀 Updating restaurant_tables type ENUM...');

        await db.query(`
            ALTER TABLE restaurant_tables 
            MODIFY COLUMN type ENUM(
                'standard', 'window', 'vip', 'outdoor', 'circle', 'long'
            ) DEFAULT 'standard'
        `);

        console.log('✅ ENUM updated successfully.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Update failed:', error.message);
        process.exit(1);
    }
}

updateTablesEnum();
