const mysql = require('mysql2');
const dotenv = require('dotenv');

dotenv.config();

const dbConfig = {
    host: process.env.MYSQL_HOST || process.env.DB_HOST || 'localhost',
    user: process.env.MYSQL_USER || process.env.DB_USER || 'root',
    password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || process.env.DB_NAME || 'booking_restaurant',
    port: process.env.MYSQL_PORT || process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    // Ensure auto-commit is enabled
    multipleStatements: false,
    dateStrings: true
};

console.log('📊 Database Configuration:');
console.log(`   Host: ${dbConfig.host}`);
console.log(`   User: ${dbConfig.user}`);
console.log(`   Database: ${dbConfig.database}`);

const pool = mysql.createPool(dbConfig);
const db = pool.promise();

// Test database connection
const testConnection = async () => {
    try {
        // ใช้ query แทน getConnection เพื่อทดสอบการเชื่อมต่อ
        await db.query('SELECT 1');
        console.log('✅ Database connected successfully!');
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:');
        console.error(`   Error: ${error.message}`);
        console.error('\n🔍 ตรวจสอบว่า:');
        console.error('   1. MySQL/XAMPP กำลังทำงานอยู่หรือไม่');
        console.error('   2. Database "' + dbConfig.database + '" ถูกสร้างแล้วหรือยัง');
        console.error('   3. Username และ Password ถูกต้องหรือไม่');
        console.error('   4. ไฟล์ .env มีการตั้งค่าถูกต้องหรือไม่');
        return false;
    }
};

// Test connection on startup (ไม่ block การเริ่มเซิร์ฟเวอร์)
testConnection().catch(err => {
    console.error('Failed to test database connection:', err);
});

module.exports = db;
