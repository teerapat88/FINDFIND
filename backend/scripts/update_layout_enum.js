const db = require('../config/db');

async function updateLayoutEnum() {
    try {
        console.log('🚀 Updating restaurant_layout_elements type ENUM...');

        await db.query(`
            ALTER TABLE restaurant_layout_elements 
            MODIFY COLUMN type ENUM(
                'entrance', 'counter', 'toilet', 'stage', 'walkway', 
                'wall_inner', 'wall_outer', 'text', 'zone_indoor', 
                'zone_outdoor', 'tree', 'chef', 'cocktail', 'musician'
            ) NOT NULL
        `);

        console.log('✅ ENUM updated successfully.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Update failed:', error.message);
        process.exit(1);
    }
}

updateLayoutEnum();
