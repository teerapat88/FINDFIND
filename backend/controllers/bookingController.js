const db = require('../config/db');

exports.createBooking = async (req, res) => {
    const { restaurant_id, people_count, reserve_date, reserve_time, table_type, table_id, coupon_id, discount_amount } = req.body;
    const user_id = req.user.id;

    try {
        // Check if table is already booked
        if (table_id) {
            // Extract HH:mm to ensure robust matching against 18:30:00 or 18:30
            const timePrefix = reserve_time.slice(0, 5);

            const [existing] = await db.query(
                `SELECT id, user_id FROM bookings 
                 WHERE table_id = ? 
                 AND reserve_date = ? 
                 AND CAST(reserve_time AS CHAR) LIKE CONCAT(?, '%')
                 AND status IN ('pending', 'confirmed')`,
                [table_id, reserve_date, timePrefix]
            );

            if (existing.length > 0) {
                if (existing[0].user_id === user_id) {
                    return res.status(400).json({ message: 'คุณได้ทำการจองโต๊ะนี้ไปแล้ว' });
                }
                return res.status(400).json({ message: 'โต๊ะนี้ถูกจองไปแล้ว กรุณาเลือกโต๊ะอื่น' });
            }
        }

        const [result] = await db.query(
            'INSERT INTO bookings (user_id, restaurant_id, people_count, reserve_date, reserve_time, table_type, table_id, coupon_id, discount_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [user_id, restaurant_id, people_count, reserve_date, reserve_time, table_type || 'Standard', table_id || null, coupon_id || null, discount_amount || 0]
        );
        res.status(201).json({ message: 'Booking created', id: result.insertId });
    } catch (error) {
        console.error('❌ Error creating booking:', error.message);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getBookingById = async (req, res) => {
    try {
        const [bookings] = await db.query(
            `SELECT b.*, r.name as restaurant_name, r.image as restaurant_image, t.table_number, u.username as customer_name, c.code as coupon_code
             FROM bookings b 
             JOIN restaurants r ON b.restaurant_id = r.id 
             JOIN users u ON b.user_id = u.id
             LEFT JOIN restaurant_tables t ON b.table_id = t.id
             LEFT JOIN coupons c ON b.coupon_id = c.id
             WHERE b.id = ?`,
            [req.params.id]
        );

        if (bookings.length === 0) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        const booking = bookings[0];

        // Security: Only the user who booked or an admin can see the details
        if (req.user.role === 'user' && booking.user_id !== req.user.id) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json(booking);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getUserBookings = async (req, res) => {
    const user_id = req.user.id;
    try {
        const [bookings] = await db.query(
            `SELECT b.*, r.name as restaurant_name, r.image as restaurant_image, t.table_number 
             FROM bookings b 
             JOIN restaurants r ON b.restaurant_id = r.id 
             LEFT JOIN restaurant_tables t ON b.table_id = t.id
             WHERE b.user_id = ? 
             ORDER BY b.reserve_date DESC, b.reserve_time DESC`,
            [user_id]
        );
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getAllBookings = async (req, res) => {
    // Admin or Restaurant Admin only
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'restaurant_admin') {
            return res.status(403).json({ message: 'Access denied. Admin rights required.' });
        }

        let query = `
            SELECT b.*, r.name as restaurant_name, u.username as user_name, u.email as user_email, u.phone as user_phone, c.code as coupon_code
            FROM bookings b 
            JOIN restaurants r ON b.restaurant_id = r.id 
            JOIN users u ON b.user_id = u.id
            LEFT JOIN coupons c ON b.coupon_id = c.id
        `;
        let params = [];

        if (req.user.role === 'restaurant_admin') {
            if (!req.user.restaurant_id) {
                return res.status(400).json({ message: 'Restaurant Admin has no restaurant assigned.' });
            }
            query += ' WHERE b.restaurant_id = ?';
            params.push(req.user.restaurant_id);
        }

        query += ' ORDER BY b.reserve_date DESC, b.reserve_time DESC';

        const [bookings] = await db.query(query, params);
        res.json(bookings);
    } catch (error) {
        console.error('Error in getAllBookings:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.updateBookingStatus = async (req, res) => {
    const { status } = req.body;
    try {
        // If restaurant_admin, check if the booking belongs to their restaurant
        if (req.user.role === 'restaurant_admin') {
            const [booking] = await db.query('SELECT restaurant_id FROM bookings WHERE id = ?', [req.params.id]);
            if (booking.length === 0 || booking[0].restaurant_id != req.user.restaurant_id) {
                return res.status(403).json({ message: 'Access denied. You can only update bookings for your own restaurant.' });
            }
        }

        await db.query('UPDATE bookings SET status = ? WHERE id = ?', [status, req.params.id]);
        res.json({ message: 'Booking status updated' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.cancelBooking = async (req, res) => {
    const user_id = req.user.id;
    const booking_id = req.params.id;
    const { reason } = req.body;

    try {
        // Check if the booking belongs to the user
        const [booking] = await db.query(
            'SELECT * FROM bookings WHERE id = ? AND user_id = ?',
            [booking_id, user_id]
        );

        if (booking.length === 0) {
            return res.status(404).json({ message: 'Booking not found or not authorized' });
        }

        // Allow cancellation if status is pending or confirmed
        const currentStatus = booking[0].status;
        if (currentStatus !== 'pending' && currentStatus !== 'confirmed' && currentStatus !== 'approved') {
            return res.status(400).json({ message: 'This booking cannot be cancelled' });
        }

        await db.query(
            "UPDATE bookings SET status = 'cancelled', cancellation_reason = ? WHERE id = ?",
            [reason || 'No reason provided', booking_id]
        );

        res.json({ message: 'Booking cancelled successfully' });
    } catch (error) {
        console.error('❌ Error in cancelBooking:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
