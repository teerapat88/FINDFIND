const db = require('../config/db');

async function seedPolishedLayout(restaurantId) {
    if (!restaurantId) {
        console.error('Please provide a restaurant ID');
        process.exit(1);
    }

    try {
        console.log(`🚀 Seeding Polished & Vivid Layout for Restaurant ID: ${restaurantId}...`);

        // 1. Clear existing layout
        await db.query('DELETE FROM restaurant_tables WHERE restaurant_id = ?', [restaurantId]);
        await db.query('DELETE FROM restaurant_layout_elements WHERE restaurant_id = ?', [restaurantId]);
        console.log('✅ Existing layout cleared.');

        // 2. Add Zones
        const zones = [
            { type: 'zone_indoor', x: 1, y: 1, w: 14, h: 12, label: 'Dining Hall' },
            { type: 'zone_outdoor', x: 15, y: 1, w: 10, h: 12, label: 'Garden Terrace' }
        ];

        for (const z of zones) {
            await db.query(
                'INSERT INTO restaurant_layout_elements (restaurant_id, type, x_pos, y_pos, width, height, label) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [restaurantId, z.type, z.x, z.y, z.w, z.h, z.label]
            );
        }

        // 3. Add Vivid Layout Elements
        const layouts = [
            { type: 'entrance', x: 1, y: 1, w: 2, h: 1, label: 'ENTRY' },
            { type: 'counter', x: 1, y: 3, w: 2, h: 2, label: 'CASHIER' }, // Top half of L
            { type: 'counter', x: 3, y: 3, w: 1, h: 1, label: '' },        // Corner of L
            { type: 'toilet', x: 1, y: 10, w: 2, h: 2, label: 'RESTROOM' },
            { type: 'stage', x: 12, y: 5, w: 2, h: 3, label: 'LIVE MUSIC' },
            { type: 'tree', x: 16, y: 2, w: 1, h: 1, label: '' },
            { type: 'tree', x: 23, y: 10, w: 1, h: 1, label: '' },
            { type: 'walkway', x: 3, y: 6, w: 9, h: 1, label: 'WALKWAY' }
        ];

        for (const l of layouts) {
            await db.query(
                'INSERT INTO restaurant_layout_elements (restaurant_id, type, x_pos, y_pos, width, height, label) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [restaurantId, l.type, l.x, l.y, l.w, l.h, l.label]
            );
        }

        // 4. Tables
        const tables = [];
        for (let x = 4; x <= 10; x += 3) {
            for (let y = 2; y <= 10; y += 3) {
                if (y === 5) continue; // Skip walkway row
                tables.push({ num: `T${x}${y}`, x, y, w: 1, h: 1, cap: 2, type: 'standard' });
            }
        }

        // Outdoor
        for (let y = 2; y <= 10; y += 2) {
            tables.push({ num: `O${y}`, x: 18, y, w: 1, h: 1, cap: 2, type: 'outdoor' });
            tables.push({ num: `O${y}B`, x: 21, y, w: 1, h: 1, cap: 2, type: 'outdoor' });
        }

        for (const t of tables) {
            await db.query(
                'INSERT INTO restaurant_tables (restaurant_id, table_number, x_pos, y_pos, width, height, capacity, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [restaurantId, t.num, t.x, t.y, t.w || 1, t.h || 1, t.cap, t.type]
            );
        }

        console.log(`🎉 Seeding complete!`);
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
        process.exit(1);
    }
}

const restaurantId = process.argv[2];
seedPolishedLayout(restaurantId);
