const db = require('../config/db');
const bcrypt = require('bcryptjs');

async function testInsert() {
    try {
        console.log('🧪 Testing database insert...\n');
        
        // Test 1: Check table exists
        console.log('1️⃣ Checking if users table exists...');
        const [tables] = await db.query(`
            SELECT TABLE_NAME 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users'
        `, [process.env.DB_NAME || 'booking_restaurant']);
        
        if (tables.length === 0) {
            console.error('❌ Users table does not exist!');
            process.exit(1);
        }
        console.log('✅ Users table exists\n');
        
        // Test 2: Check current user count
        console.log('2️⃣ Checking current user count...');
        const [countBefore] = await db.query('SELECT COUNT(*) as count FROM users');
        console.log(`   Current users: ${countBefore[0].count}\n`);
        
        // Test 3: Try to insert a test user
        console.log('3️⃣ Attempting to insert test user...');
        const testEmail = `test_${Date.now()}@test.com`;
        const testUsername = `testuser_${Date.now()}`;
        const testPassword = await bcrypt.hash('test1234', 10);
        
        console.log(`   Email: ${testEmail}`);
        console.log(`   Username: ${testUsername}`);
        console.log(`   Password hash length: ${testPassword.length}`);
        
        const [result] = await db.query(
            'INSERT INTO users (username, password, email, phone) VALUES (?, ?, ?, ?)',
            [testUsername, testPassword, testEmail, '0812345678']
        );
        
        console.log(`   Insert ID: ${result.insertId}`);
        console.log(`   Affected Rows: ${result.affectedRows}\n`);
        
        if (!result.insertId) {
            console.error('❌ Insert failed - No insertId returned!');
            process.exit(1);
        }
        
        // Test 4: Verify the insert
        console.log('4️⃣ Verifying insert...');
        const [verify] = await db.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
        
        if (verify.length === 0) {
            console.error('❌ User not found after insert!');
            process.exit(1);
        }
        
        console.log('✅ User found in database:');
        console.log(`   ID: ${verify[0].id}`);
        console.log(`   Username: ${verify[0].username}`);
        console.log(`   Email: ${verify[0].email}`);
        console.log(`   Role: ${verify[0].role}`);
        console.log(`   Created: ${verify[0].created_at}\n`);
        
        // Test 5: Check user count after insert
        console.log('5️⃣ Checking user count after insert...');
        const [countAfter] = await db.query('SELECT COUNT(*) as count FROM users');
        console.log(`   Users after insert: ${countAfter[0].count}`);
        console.log(`   Difference: ${countAfter[0].count - countBefore[0].count}\n`);
        
        // Clean up - delete test user
        console.log('6️⃣ Cleaning up test user...');
        await db.query('DELETE FROM users WHERE id = ?', [result.insertId]);
        console.log('✅ Test user deleted\n');
        
        console.log('✅ All tests passed! Database insert is working correctly.');
        process.exit(0);
        
    } catch (error) {
        console.error('\n❌ Test failed:');
        console.error(`   Error: ${error.message}`);
        console.error(`   Code: ${error.code}`);
        console.error(`   SQL State: ${error.sqlState}`);
        console.error(`   SQL Message: ${error.sqlMessage}`);
        process.exit(1);
    }
}

// Load environment variables
require('dotenv').config();

testInsert();







