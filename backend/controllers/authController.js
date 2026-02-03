const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

exports.register = async (req, res) => {
    console.log('\n🔵 ===== REGISTER REQUEST =====');
    console.log('📦 Full request body:', JSON.stringify(req.body, null, 2));
    console.log('📦 Request headers:', JSON.stringify(req.headers, null, 2));

    const { username, password, email, phone } = req.body;

    console.log('📝 Extracted data:', {
        username: username || 'MISSING',
        email: email || 'MISSING',
        password: password ? '***' : 'MISSING',
        phone: phone || 'not provided'
    });

    // Validation
    if (!username || !password || !email) {
        return res.status(400).json({ message: 'กรุณากรอกข้อมูลให้ครบถ้วน (username, password, email)' });
    }

    try {
        // ตรวจสอบว่าตาราง users มีอยู่หรือไม่
        try {
            await db.query('SELECT 1 FROM users LIMIT 1');
        } catch (tableError) {
            console.error('❌ Table users does not exist:', tableError.message);
            return res.status(500).json({
                message: 'ตาราง users ยังไม่ถูกสร้าง กรุณารันสคริปต์ init_db.js ก่อน',
                error: tableError.message
            });
        }

        // Check if user exists
        console.log('🔍 Checking if user exists:', email);
        const [existing] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            console.log('⚠️ Email already exists:', email);
            return res.status(400).json({ message: 'อีเมลนี้ถูกใช้งานแล้ว' });
        }

        console.log('🔐 Hashing password...');
        const hashedPassword = await bcrypt.hash(password, 10);

        console.log('💾 Inserting user into database...');
        console.log('   SQL: INSERT INTO users (username, password, email, phone) VALUES (?, ?, ?, ?)');
        console.log('   Params:', { username, email, phone: phone || null, passwordLength: hashedPassword.length });

        const [result] = await db.query(
            'INSERT INTO users (username, password, email, phone) VALUES (?, ?, ?, ?)',
            [username, hashedPassword, email, phone || null]
        );

        console.log('📊 Insert result:', {
            insertId: result.insertId,
            affectedRows: result.affectedRows,
            warningCount: result.warningCount
        });

        if (!result.insertId) {
            console.error('❌ No insertId returned! Insert may have failed.');
            return res.status(500).json({
                message: 'การบันทึกข้อมูลล้มเหลว กรุณาลองอีกครั้ง',
                error: 'No insertId returned'
            });
        }

        console.log('✅ User registered successfully:', {
            userId: result.insertId,
            username,
            email
        });

        // ตรวจสอบว่าข้อมูลถูกบันทึกจริงหรือไม่
        const [verify] = await db.query('SELECT id, username, email, role, created_at FROM users WHERE id = ?', [result.insertId]);
        if (verify.length > 0) {
            console.log('✅ Verified user in database:', verify[0]);
        } else {
            console.error('❌ User not found in database after insert!');
            return res.status(500).json({
                message: 'ข้อมูลไม่ถูกบันทึก กรุณาลองอีกครั้ง',
                error: 'User not found after insert'
            });
        }

        res.status(201).json({
            message: 'ลงทะเบียนสำเร็จ',
            userId: result.insertId
        });
    } catch (error) {
        console.error('❌ Register error:', error);
        res.status(500).json({
            message: 'เกิดข้อผิดพลาดในการลงทะเบียน',
            error: error.message
        });
    }
};

exports.registerShopAdmin = async (req, res) => {
    const {
        username, password, email, phone,
        restaurant_name, restaurant_description, restaurant_district,
        house_number, soi, sub_district, road,
        open_time, close_time, starting_price
    } = req.body;

    if (!username || !password || !email || !restaurant_name || !restaurant_district) {
        return res.status(400).json({ message: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน (ชื่อผู้ใช้, อีเมล, รหัสผ่าน, ชื่อร้าน, และเขต)' });
    }

    try {
        const [existing] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ message: 'อีเมลนี้ถูกใช้งานแล้ว' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // 1. Create a pending restaurant
        const [resResult] = await db.query(
            'INSERT INTO restaurants (name, description, district, house_number, soi, sub_district, road, open_time, close_time, starting_price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [restaurant_name, restaurant_description || '', restaurant_district, house_number || '', soi || '', sub_district || '', road || '', open_time || '10:00', close_time || '22:00', starting_price || 0, 'pending']
        );
        const restaurantId = resResult.insertId;

        // 2. Create the pending restaurant admin
        await db.query(
            'INSERT INTO users (username, password, email, phone, role, restaurant_id, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [username, hashedPassword, email, phone || null, 'restaurant_admin', restaurantId, 'pending']
        );

        res.status(201).json({
            message: 'ลงทะเบียนผู้ดูแลร้านสำเร็จ กรุณารอการตรวจสอบจากผู้ดูแลระบบหลัก'
        });
    } catch (error) {
        console.error('❌ Register Shop Admin error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.login = async (req, res) => {
    console.log('\n🔵 ===== LOGIN REQUEST =====');
    console.log('📦 Full request body:', JSON.stringify(req.body, null, 2));

    const { email, password } = req.body;

    console.log('📝 Extracted data:', {
        email: email || 'MISSING',
        password: password ? '***' : 'MISSING'
    });

    // Validation
    if (!email || !password) {
        console.log('❌ Validation failed: Missing email or password');
        return res.status(400).json({ message: 'กรุณากรอกอีเมลและรหัสผ่าน' });
    }

    try {
        const [users] = await db.query('SELECT * FROM users WHERE \`email\` = ?', [email]);
        if (users.length === 0) {
            return res.status(400).json({ message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
        }

        const user = users[0];

        // Check user status
        if (user.status === 'pending') {
            return res.status(403).json({ message: 'บัญชีของคุณอยู่ระหว่างการตรวจสอบ กรุณารอการอนุมัติจากผู้ดูแลระบบ' });
        } else if (user.status === 'suspended') {
            return res.status(403).json({ message: 'บัญชีของคุณถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
        }

        const jwtSecret = process.env.JWT_SECRET || 'default-secret-key-change-in-production';
        const token = jwt.sign({ id: user.id, role: user.role, restaurant_id: user.restaurant_id }, jwtSecret, { expiresIn: '1d' });

        console.log('✅ User logged in:', { userId: user.id, email });
        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                restaurant_id: user.restaurant_id
            }
        });
    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({
            message: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ',
            error: error.message
        });
    }
};

exports.getMe = async (req, res) => {
    try {
        const [users] = await db.query('SELECT id, username, email, role, phone, profile_image, restaurant_id, status FROM users WHERE id = ?', [req.user.id]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ user: users[0] });
    } catch (error) {
        console.error('❌ GetMe error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
