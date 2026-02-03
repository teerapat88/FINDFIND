const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

async function checkAndInitDB() {
    try {
        console.log('🔍 Checking database connection...');
        
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            multipleStatements: true
        });

        const dbName = process.env.DB_NAME || 'booking_restaurant';
        
        // Create database if not exists
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
        console.log(`✅ Database "${dbName}" exists or created`);
        
        // Use database
        await connection.query(`USE \`${dbName}\`;`);
        
        // Check if tables exist
        const [tables] = await connection.query(`
            SELECT TABLE_NAME 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = ?
        `, [dbName]);
        
        const tableNames = tables.map(t => t.TABLE_NAME);
        console.log('📊 Existing tables:', tableNames.length > 0 ? tableNames.join(', ') : 'None');
        
        // If users table doesn't exist, create all tables
        if (!tableNames.includes('users')) {
            console.log('📝 Creating tables...');
            const sqlPath = path.join(__dirname, '../../database/init.sql');
            const sql = fs.readFileSync(sqlPath, 'utf8');
            await connection.query(sql);
            console.log('✅ All tables created successfully');
        } else {
            console.log('✅ Tables already exist');
            
            // Check users table
            const [users] = await connection.query('SELECT COUNT(*) as count FROM users');
            console.log(`📊 Users in database: ${users[0].count}`);
        }

        await connection.end();
        console.log('✅ Database check completed');
        return true;
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error('\n🔍 ตรวจสอบว่า:');
        console.error('   1. MySQL/XAMPP กำลังทำงานอยู่หรือไม่');
        console.error('   2. Username และ Password ในไฟล์ .env ถูกต้องหรือไม่');
        return false;
    }
}

checkAndInitDB().then(success => {
    if (success) {
        console.log('\n✅ Database is ready!');
        process.exit(0);
    } else {
        console.log('\n❌ Database setup failed!');
        process.exit(1);
    }
});







