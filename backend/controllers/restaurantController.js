const db = require('../config/db');

exports.getAllRestaurants = async (req, res) => {
    try {
        const startTime = Date.now();
        console.log('🔍 Fetching all restaurants...');

        const { district } = req.query;

        let query = 'SELECT * FROM restaurants';
        let params = [];
        let conditions = [];

        // Filter by district if provided
        if (district && district !== 'ทั้งหมด') {
            conditions.push('district = ?');
            params.push(district);
        }

        // If restaurant_admin, only show their own restaurant
        if (req.user && req.user.role === 'restaurant_admin') {
            conditions.push('id = ?');
            params.push(req.user.restaurant_id);
        } else if (!req.user || req.user.role === 'user') {
            // For guests and regular users, only show active restaurants
            conditions.push('status = ?');
            params.push('active');
        }
        // System admin sees all

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY id DESC';

        const [restaurants] = await db.query(query, params);

        const duration = Date.now() - startTime;
        console.log(`✅ Fetched ${restaurants.length} restaurants in ${duration}ms`);

        res.json(restaurants);
    } catch (error) {
        console.error('❌ Error fetching restaurants:', error.message);
        res.status(500).json({
            message: 'เกิดข้อผิดพลาดในการดึงข้อมูลร้านอาหาร',
            error: error.message
        });
    }
};

exports.getRestaurantById = async (req, res) => {
    try {
        const [restaurants] = await db.query('SELECT * FROM restaurants WHERE id = ?', [req.params.id]);
        if (restaurants.length === 0) {
            return res.status(404).json({ message: 'Restaurant not found' });
        }

        const restaurant = restaurants[0];

        // Fetch gallery images
        const [images] = await db.query('SELECT * FROM restaurant_images WHERE restaurant_id = ?', [req.params.id]);
        restaurant.gallery = images;

        res.json(restaurant);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.createRestaurant = async (req, res) => {
    console.log('🚀 Create Restaurant Body:', req.body);
    console.log('📂 Create Restaurant Files:', req.files);
    const { name, description, district, house_number, soi, sub_district, road, open_time, close_time, starting_price } = req.body;
    const image = req.files && req.files.image ? req.files.image[0].path.replace(/\\/g, '/') : null;
    const galleryFiles = req.files && req.files.gallery ? req.files.gallery : [];

    // Only admin or restaurant_admin can create
    if (req.user.role !== 'admin' && req.user.role !== 'restaurant_admin') {
        return res.status(403).json({ message: 'Access denied.' });
    }

    try {
        const [result] = await db.query(
            'INSERT INTO restaurants (name, description, district, house_number, soi, sub_district, road, image, open_time, close_time, starting_price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [name, description, district || '', house_number || '', soi || '', sub_district || '', road || '', image, open_time, close_time, starting_price || 0, req.user.role === 'admin' ? 'active' : 'pending']
        );

        const restaurantId = result.insertId;

        // Save gallery images
        if (galleryFiles.length > 0) {
            try {
                const values = galleryFiles.map(file => [restaurantId, file.path.replace(/\\/g, '/')]);
                await db.query('INSERT INTO restaurant_images (restaurant_id, image_path) VALUES ?', [values]);
                console.log(`✅ Saved ${galleryFiles.length} gallery images for restaurant ${restaurantId}`);
            } catch (err) {
                console.error('❌ Error saving gallery images:', err);
            }
        }

        // If restaurant_admin created it, link to their user account
        if (req.user.role === 'restaurant_admin') {
            await db.query('UPDATE users SET restaurant_id = ? WHERE id = ?', [restaurantId, req.user.id]);
        }

        res.status(201).json({ message: 'Restaurant created', id: restaurantId });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.updateRestaurant = async (req, res) => {
    console.log('🚀 Update Restaurant ID:', req.params.id);
    console.log('🚀 Update Restaurant Body:', req.body);
    console.log('📂 Update Restaurant Files:', req.files);
    const { name, description, district, house_number, soi, sub_district, road, open_time, close_time, deleting_image, delete_gallery_ids, starting_price } = req.body;
    const image = req.files && req.files.image ? req.files.image[0].path.replace(/\\/g, '/') : undefined;
    const galleryFiles = req.files && req.files.gallery ? req.files.gallery : [];

    // Check permissions
    if (req.user.role === 'restaurant_admin' && req.user.restaurant_id != req.params.id) {
        return res.status(403).json({ message: 'Access denied. You can only update your own restaurant.' });
    }

    try {
        let query = 'UPDATE restaurants SET name = ?, description = ?, district = ?, house_number = ?, soi = ?, sub_district = ?, road = ?, open_time = ?, close_time = ?, starting_price = ?';
        let params = [name, description, district || '', house_number || '', soi || '', sub_district || '', road || '', open_time, close_time, starting_price || 0];

        if (image) {
            query += ', image = ?';
            params.push(image);
        }

        query += ' WHERE id = ?';
        params.push(req.params.id);

        await db.query(query, params);

        // Delete specified gallery images
        if (delete_gallery_ids) {
            const idsToDelete = Array.isArray(delete_gallery_ids) ? delete_gallery_ids : [delete_gallery_ids];
            if (idsToDelete.length > 0) {
                await db.query('DELETE FROM restaurant_images WHERE id IN (?) AND restaurant_id = ?', [idsToDelete, req.params.id]);
            }
        }

        // Add new gallery images
        if (galleryFiles.length > 0) {
            try {
                const values = galleryFiles.map(file => [req.params.id, file.path.replace(/\\/g, '/')]);
                await db.query('INSERT INTO restaurant_images (restaurant_id, image_path) VALUES ?', [values]);
                console.log(`✅ Added ${galleryFiles.length} new gallery images for restaurant ${req.params.id}`);
            } catch (err) {
                console.error('❌ Error adding gallery images:', err);
            }
        }

        res.json({ message: 'Restaurant updated' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.deleteRestaurant = async (req, res) => {
    // Only super admin can delete restaurants
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Only super admin can delete restaurants.' });
    }
    try {
        await db.query('DELETE FROM restaurants WHERE id = ?', [req.params.id]);
        res.json({ message: 'Restaurant deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getRestaurantTables = async (req, res) => {
    const { id } = req.params;
    const { reserve_date, reserve_time } = req.query;

    try {
        // Fetch all tables for the restaurant
        const [tables] = await db.query(
            'SELECT * FROM restaurant_tables WHERE restaurant_id = ?',
            [id]
        );

        if (!reserve_date || !reserve_time) {
            const [layout] = await db.query(
                'SELECT * FROM restaurant_layout_elements WHERE restaurant_id = ?',
                [id]
            );
            return res.json({
                tables: tables.map(t => ({ ...t, is_booked: false })),
                layout: layout || []
            });
        }

        // Fetch bookings for this restaurant at this date and time
        // We use LIKE matching for robust HH:mm comparison
        const timePrefix = reserve_time.slice(0, 5); // Ensure HH:mm

        const [bookings] = await db.query(
            `SELECT table_id FROM bookings 
             WHERE restaurant_id = ? 
             AND reserve_date = ? 
             AND CAST(reserve_time AS CHAR) LIKE CONCAT(?, '%')
             AND status IN ('pending', 'confirmed')`,
            [id, reserve_date, timePrefix]
        );

        const bookedTableIds = bookings.map(b => b.table_id);

        const tablesWithStatus = tables.map(table => ({
            ...table,
            is_booked: bookedTableIds.includes(table.id)
        }));

        // Fetch layout elements
        const [layout] = await db.query(
            'SELECT * FROM restaurant_layout_elements WHERE restaurant_id = ?',
            [id]
        );

        res.json({ tables: tablesWithStatus, layout });
    } catch (error) {
        console.error('❌ Error fetching tables:', error.message);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.createLayoutElement = async (req, res) => {
    const { id: restaurant_id } = req.params;
    const { type, x_pos, y_pos, label, width, height } = req.body;

    try {
        const [result] = await db.query(
            'INSERT INTO restaurant_layout_elements (restaurant_id, type, x_pos, y_pos, label, width, height) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [restaurant_id, type, x_pos, y_pos, label, width || 1, height || 1]
        );
        res.status(201).json({ message: 'Layout element created', id: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.deleteLayoutElement = async (req, res) => {
    const { elementId } = req.params;

    try {
        await db.query('DELETE FROM restaurant_layout_elements WHERE id = ?', [elementId]);
        res.json({ message: 'Layout element deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.createTable = async (req, res) => {
    const { id: restaurant_id } = req.params;
    const { table_number, x_pos, y_pos, capacity, type, width, height } = req.body;

    try {
        const [result] = await db.query(
            'INSERT INTO restaurant_tables (restaurant_id, table_number, x_pos, y_pos, capacity, type, width, height) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [restaurant_id, table_number, x_pos, y_pos, capacity, type || 'standard', width || 1, height || 1]
        );
        res.status(201).json({ message: 'Table created', id: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.updateTable = async (req, res) => {
    const { tableId } = req.params;
    const { table_number, x_pos, y_pos, capacity, type, width, height } = req.body;

    try {
        await db.query(
            'UPDATE restaurant_tables SET table_number = ?, x_pos = ?, y_pos = ?, capacity = ?, type = ?, width = ?, height = ? WHERE id = ?',
            [table_number, x_pos, y_pos, capacity, type, width || 1, height || 1, tableId]
        );
        res.json({ message: 'Table updated' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.deleteTable = async (req, res) => {
    const { tableId } = req.params;

    try {
        await db.query('DELETE FROM restaurant_tables WHERE id = ?', [tableId]);
        res.json({ message: 'Table deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getPopularRestaurants = async (req, res) => {
    try {
        const { district } = req.query;
        let query = `
            SELECT r.*, COUNT(b.id) as booking_count
            FROM restaurants r
            LEFT JOIN bookings b ON r.id = b.restaurant_id AND b.status IN ('pending', 'confirmed')
            WHERE r.status = 'active'
        `;
        let params = [];

        if (district && district !== 'ทั้งหมด') {
            query += ' AND r.district = ?';
            params.push(district);
        }

        query += `
            GROUP BY r.id
            ORDER BY booking_count DESC
            LIMIT 10
        `;

        const [restaurants] = await db.query(query, params);
        res.json(restaurants);
    } catch (error) {
        console.error('❌ Error fetching popular restaurants:', error.message);
        res.status(500).json({
            message: 'เกิดข้อผิดพลาดในการดึงข้อมูลร้านอาหารยอดนิยม',
            error: error.message
        });
    }
};

exports.getDashboardStats = async (req, res) => {
    try {
        const { role, restaurant_id } = req.user;
        let stats = {
            restaurants: 0,
            bookings_today: 0,
            users: 0,
            total_revenue: 0,
            daily_stats: []
        };

        if (role === 'admin') {
            const [[resCount]] = await db.query('SELECT COUNT(*) as count FROM restaurants');
            const [[bookCount]] = await db.query('SELECT COUNT(*) as count FROM bookings WHERE DATE(reserve_date) = CURDATE()');
            const [[userCount]] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = "user"');
            const [[revCount]] = await db.query('SELECT SUM(amount) as total FROM memberships WHERE payment_status = "completed"');

            stats.restaurants = resCount.count;
            stats.bookings_today = bookCount.count;
            stats.users = userCount.count;
            stats.total_revenue = revCount.total || 0;

            // Daily Stats for System Admin (Last 7 days)
            const [dailyData] = await db.query(`
                SELECT 
                    DATE_FORMAT(dates.date, '%d/%m') as date_label,
                    IFNULL(COUNT(DISTINCT v.id), 0) as visitors,
                    IFNULL(COUNT(DISTINCT b.id), 0) as bookings
                FROM (
                    SELECT CURDATE() - INTERVAL (a.a + (10 * b.a)) DAY as date
                    FROM (SELECT 0 as a UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) as a
                    CROSS JOIN (SELECT 0 as a UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) as b
                ) dates
                LEFT JOIN bookings b ON DATE(b.created_at) = dates.date
                LEFT JOIN users v ON DATE(v.created_at) = dates.date -- Using user creation as a proxy for visitors for now
                WHERE dates.date >= CURDATE() - INTERVAL 6 DAY
                GROUP BY dates.date
                ORDER BY dates.date ASC
            `);
            stats.daily_stats = dailyData;

        } else if (role === 'restaurant_admin') {
            const [[bookCount]] = await db.query('SELECT COUNT(*) as count FROM bookings WHERE restaurant_id = ? AND DATE(reserve_date) = CURDATE()', [restaurant_id]);
            const [[userCount]] = await db.query('SELECT COUNT(DISTINCT user_id) as count FROM bookings WHERE restaurant_id = ?', [restaurant_id]);
            const [[membership]] = await db.query('SELECT membership_status, membership_expiry FROM restaurants WHERE id = ?', [restaurant_id]);

            stats.restaurants = 1;
            stats.bookings_today = bookCount.count;
            stats.users = userCount.count;
            stats.membership = membership;

            // Daily Stats for Shop Admin (Last 7 days)
            const [dailyData] = await db.query(`
                SELECT 
                    DATE_FORMAT(dates.date, '%d/%m') as date_label,
                    IFNULL(COUNT(DISTINCT b.user_id), 0) as visitors,
                    IFNULL(COUNT(DISTINCT b.id), 0) as bookings
                FROM (
                    SELECT CURDATE() - INTERVAL (a.a + (10 * b.a)) DAY as date
                    FROM (SELECT 0 as a UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) as a
                    CROSS JOIN (SELECT 0 as a UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) as b
                ) dates
                LEFT JOIN bookings b ON DATE(b.reserve_date) = dates.date AND b.restaurant_id = ?
                WHERE dates.date >= CURDATE() - INTERVAL 6 DAY
                GROUP BY dates.date
                ORDER BY dates.date ASC
            `, [restaurant_id]);
            stats.daily_stats = dailyData;
        }

        res.json(stats);
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getSystemRevenue = async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied.' });
    }

    try {
        // Get monthly revenue for the last 12 months
        const [monthly] = await db.query(`
            SELECT 
                DATE_FORMAT(payment_date, '%Y-%m') as month,
                SUM(amount) as revenue,
                COUNT(*) as count
            FROM memberships
            WHERE payment_status = 'completed'
            GROUP BY month
            ORDER BY month ASC
            LIMIT 12
        `);

        // Get recent transactions
        const [recent] = await db.query(`
            SELECT m.*, r.name as restaurant_name
            FROM memberships m
            JOIN restaurants r ON m.restaurant_id = r.id
            WHERE m.payment_status = 'completed'
            ORDER BY m.payment_date DESC
            LIMIT 10
        `);

        res.json({ monthly, recent });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.payMembership = async (req, res) => {
    const { restaurant_id } = req.body;
    const amount = 9999;

    // Permissions check
    if (req.user.role !== 'admin' && (req.user.role === 'restaurant_admin' && req.user.restaurant_id != restaurant_id)) {
        return res.status(403).json({ message: 'Access denied.' });
    }

    try {
        const transaction_ref = `TXN-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
        const expiry_date = new Date();
        expiry_date.setFullYear(expiry_date.getFullYear() + 1);
        const expiryDateStr = expiry_date.toISOString().slice(0, 10);

        // Record transaction
        await db.query(
            'INSERT INTO memberships (restaurant_id, amount, payment_status, payment_date, expiry_date, transaction_ref) VALUES (?, ?, ?, NOW(), ?, ?)',
            [restaurant_id, amount, 'completed', expiryDateStr, transaction_ref]
        );

        // Update restaurant
        await db.query(
            'UPDATE restaurants SET membership_status = "active", membership_expiry = ? WHERE id = ?',
            [expiryDateStr, restaurant_id]
        );

        res.json({ message: 'Membership payment successful', transaction_ref });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
