const db = require('../config/db');

async function updateTablesSize() {
    try {
        console.log('🚀 Starting Tables Size Update...');

        const [columns] = await db.query(`
            SELECT COLUMN_NAME 
            FROM information_schema.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'restaurant_tables' 
            AND (COLUMN_NAME = 'width' OR COLUMN_NAME = 'height')
        `);

        if (columns.length < 2) {
            console.log('Creating width and height columns...');
            if (!columns.some(col => col.COLUMN_NAME === 'width')) {
                await db.query('ALTER TABLE restaurant_tables ADD COLUMN width INT DEFAULT 1');
                console.log('✅ Column "width" added to "restaurant_tables".');
            }
            if (!columns.some(col => col.COLUMN_NAME === 'height')) {
                await db.query('ALTER TABLE restaurant_tables ADD COLUMN height INT DEFAULT 1');
                console.log('✅ Column "height" added to "restaurant_tables".');
            }
        } else {
            console.log('ℹ️ Columns "width" and "height" already exist.');
        }

        console.log('🎉 Database update completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Update failed:', error);
        process.exit(1);
    }
}

updateTablesSize();
