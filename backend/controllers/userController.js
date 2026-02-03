const db = require('../config/db');
const bcrypt = require('bcryptjs');

// ดึงข้อมูลผู้ใช้ทั้งหมด (สำหรับ admin)
exports.getAllUsers = async (req, res) => {
    // Check for admin role
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }

    try {
        const [users] = await db.query(`
            SELECT \`id\`, \`username\`, \`email\`, \`phone\`, \`role\`, \`restaurant_id\`, \`status\`, \`created_at\` 
            FROM users 
            ORDER BY created_at DESC
        `);
        res.json(users);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้', error: error.message });
    }
};

// ดึงข้อมูลผู้ใช้ตาม ID
exports.getUserById = async (req, res) => {
    // Admin can view any user, or user can view themselves
    if (req.user.role !== 'admin' && req.user.id != req.params.id) {
        return res.status(403).json({ message: 'Access denied.' });
    }

    try {
        const [users] = await db.query('SELECT \`id\`, \`username\`, \`email\`, \`phone\`, \`role\`, \`created_at\` FROM users WHERE \`id\` = ?', [req.params.id]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'ไม่พบข้อมูลผู้ใช้' });
        }
        res.json(users[0]);
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้', error: error.message });
    }
};

// ลบผู้ใช้ (สำหรับ admin)
exports.deleteUser = async (req, res) => {
    // Check for admin role
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }

    try {
        const userId = req.params.id;

        // ตรวจสอบว่าผู้ใช้มีอยู่หรือไม่
        const [users] = await db.query('SELECT id, role FROM users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'ไม่พบข้อมูลผู้ใช้' });
        }


        // ป้องกันการลบ admin
        if (users[0].role === 'admin') {
            return res.status(400).json({ message: 'ไม่สามารถลบผู้ดูแลระบบได้' });
        }

        // ลบผู้ใช้
        await db.query('DELETE FROM users WHERE id = ?', [userId]);
        res.json({ message: 'ลบผู้ใช้สำเร็จ' });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการลบผู้ใช้', error: error.message });
    }
};

// Update User Profile (Self)
exports.updateProfile = async (req, res) => {
    const userId = req.user.id;
    const { username, email, phone, currentPassword, newPassword } = req.body;
    let profileImage = req.file ? req.file.path : undefined;

    // Fix path for windows if needed - relative path
    if (profileImage) {
        // Assuming path starts with 'uploads\' or similar, just replace backslashes
        profileImage = profileImage.replace(/\\/g, '/');
    }

    try {
        // 1. Check if user exists
        const [users] = await db.query('SELECT * FROM users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const user = users[0];

        // 2. Handle Password Change (Optional)
        let passwordHash = user.password;
        if (currentPassword && newPassword) {
            const isMatch = await bcrypt.compare(currentPassword, user.password);
            if (!isMatch) {
                return res.status(400).json({ message: 'Incorrect current password' });
            }
            passwordHash = await bcrypt.hash(newPassword, 10);
        }

        // 3. Prepare Update Query
        // Only update fields that are provided
        const updateFields = [];
        const updateValues = [];

        if (username) {
            updateFields.push('username = ?');
            updateValues.push(username);
        }
        if (email) {
            updateFields.push('email = ?');
            updateValues.push(email);
        }
        if (phone !== undefined) { // Allow empty string to clear phone
            updateFields.push('phone = ?');
            updateValues.push(phone);
        }
        if (profileImage) {
            updateFields.push('profile_image = ?');
            updateValues.push(profileImage);
        }
        if (currentPassword && newPassword) {
            updateFields.push('password = ?');
            updateValues.push(passwordHash);
        }

        if (updateFields.length === 0) {
            return res.json({ message: 'No changes made' });
        }

        updateValues.push(userId); // For WHERE clause

        const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
        await db.query(sql, updateValues);

        // Fetch updated user to return (excluding password)
        const [updatedUser] = await db.query('SELECT \`id\`, \`username\`, \`email\`, \`phone\`, \`role\`, \`profile_image\`, \`created_at\` FROM users WHERE \`id\` = ?', [userId]);

        res.json({
            message: 'Profile updated successfully',
            user: updatedUser[0]
        });

    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({ message: 'Server error updating profile', error: error.message });
    }
};

// Update User (Admin only)
exports.updateUser = async (req, res) => {
    // Only super admin can manage other users' roles and restaurant assignment
    console.log('📝 Admin Update User Request:', {
        adminUser: req.user,
        targetId: req.params.id,
        body: req.body
    });

    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Super admin only.' });
    }

    const { id } = req.params;
    const { role, restaurant_id, status } = req.body;

    try {
        // Fetch current user info
        const [users] = await db.query('SELECT role, restaurant_id, status FROM users WHERE id = ?', [id]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'ไม่พบผู้ใช้ที่ต้องการแก้ไข' });
        }
        const currentUser = users[0];

        // Ensure restaurant_id is null if not provided or invalid
        const finalRole = role || currentUser.role;
        const finalRestaurantId = (finalRole === 'restaurant_admin') ? (restaurant_id || currentUser.restaurant_id) : null;
        const finalStatus = status || currentUser.status;

        const [result] = await db.query(
            'UPDATE users SET \`role\` = ?, \`restaurant_id\` = ?, \`status\` = ? WHERE \`id\` = ?',
            [finalRole, finalRestaurantId, finalStatus, parseInt(id)]
        );

        // If approving a restaurant_admin, also activate their restaurant
        if (finalStatus === 'active' && finalRole === 'restaurant_admin' && finalRestaurantId) {
            await db.query('UPDATE restaurants SET status = "active" WHERE id = ?', [finalRestaurantId]);
        }

        console.log('✅ Update Result:', result);
        res.json({ message: 'อัปเดตข้อมูลผู้ใช้สำเร็จ' });
    } catch (error) {
        console.error('❌ Error updating user:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการอัปเดตข้อมูล', error: error.message });
    }
}; exports.getPendingPartners = async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }

    try {
        const [partners] = await db.query(`
            SELECT 
                u.id, u.username, u.email, u.phone, u.status, u.created_at,
                r.id as restaurant_id, r.name as restaurant_name, 
                r.description as restaurant_description, r.status as restaurant_status
            FROM users u
            JOIN restaurants r ON u.restaurant_id = r.id
            WHERE u.role = 'restaurant_admin' AND u.status = 'pending'
            ORDER BY u.created_at DESC
        `);
        res.json(partners);
    } catch (error) {
        console.error('Error fetching pending partners:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
