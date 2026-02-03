// สคริปต์สำหรับสร้าง Admin User โดยใช้ bcrypt
// รันด้วย Node.js: node create_admin.js

const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function createAdmin() {
    try {
        // เชื่อมต่อฐานข้อมูล
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('✓ เชื่อมต่อฐานข้อมูลสำเร็จ');

        // ข้อมูล Admin
        const adminData = {
            username: 'admin',
            email: 'admin@findfind.com',
            password: 'admin123', // รหัสผ่านเริ่มต้น (ควรเปลี่ยนหลังเข้าระบบ)
            phone: '0812345678',
            role: 'admin'
        };

        // เข้ารหัสรหัสผ่าน
        const hashedPassword = await bcrypt.hash(adminData.password, 10);
        console.log('✓ เข้ารหัสรหัสผ่านสำเร็จ');

        // ตรวจสอบว่ามี admin อยู่แล้วหรือไม่
        const [existing] = await connection.execute(
            'SELECT id FROM users WHERE email = ?',
            [adminData.email]
        );

        if (existing.length > 0) {
            console.log('⚠ Admin user มีอยู่แล้ว (email: ' + adminData.email + ')');

            // อัพเดทรหัสผ่านใหม่
            await connection.execute(
                'UPDATE users SET password = ? WHERE email = ?',
                [hashedPassword, adminData.email]
            );
            console.log('✓ อัพเดทรหัสผ่าน admin สำเร็จ');
        } else {
            // สร้าง admin user ใหม่
            const [result] = await connection.execute(
                'INSERT INTO users (username, email, password, phone, role) VALUES (?, ?, ?, ?, ?)',
                [adminData.username, adminData.email, hashedPassword, adminData.phone, adminData.role]
            );
            console.log('✓ สร้าง Admin user สำเร็จ (ID: ' + result.insertId + ')');
        }

        console.log('\n========================================');
        console.log('Admin Login Credentials:');
        console.log('========================================');
        console.log('Email:    ' + adminData.email);
        console.log('Password: ' + adminData.password);
        console.log('========================================');
        console.log('\n⚠ แนะนำให้เปลี่ยนรหัสผ่านหลังเข้าระบบครั้งแรก');

        await connection.end();
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

createAdmin();
