# คู่มือการตั้งค่า Backend

## การตั้งค่าฐานข้อมูล

### 1. สร้างไฟล์ .env

คัดลอกไฟล์ `.env.example` เป็น `.env`:

```bash
copy .env.example .env
```

หรือสร้างไฟล์ `.env` ใหม่ในโฟลเดอร์ `backend/` ด้วยเนื้อหาดังนี้:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=booking_restaurant
PORT=3001
JWT_SECRET=your-secret-key-here-change-in-production
```

### 2. ตั้งค่า MySQL/XAMPP

1. เปิด XAMPP Control Panel
2. เริ่ม Apache และ MySQL
3. ตรวจสอบว่า MySQL ทำงานที่ port 3306

### 3. สร้างฐานข้อมูล

รันสคริปต์เพื่อสร้างฐานข้อมูลและตาราง:

```bash
cd backend
node scripts/init_db.js
```

หรือสร้างฐานข้อมูลด้วยตนเอง:

1. เปิด phpMyAdmin (http://localhost/phpmyadmin)
2. สร้างฐานข้อมูลชื่อ `booking_restaurant`
3. Import ไฟล์ `database/init.sql`

### 4. ทดสอบการเชื่อมต่อ

เริ่มเซิร์ฟเวอร์:

```bash
cd backend
npm start
```

หรือใช้ nodemon สำหรับ development:

```bash
npm run dev
```

ตรวจสอบการเชื่อมต่อฐานข้อมูล:
- ดูที่ console จะแสดงสถานะการเชื่อมต่อ
- หรือเปิดเบราว์เซอร์ไปที่: http://localhost:3001/api/test-db

### 5. สร้าง Admin User (ถ้าต้องการ)

```bash
cd backend
node scripts/create_admin.js
```

## การแก้ไขปัญหา

### ปัญหา: Database connection failed

**วิธีแก้:**
1. ตรวจสอบว่า MySQL/XAMPP กำลังทำงานอยู่
2. ตรวจสอบไฟล์ `.env` ว่ามีการตั้งค่าถูกต้อง
3. ตรวจสอบว่า database `booking_restaurant` ถูกสร้างแล้ว
4. ตรวจสอบ username และ password ใน `.env`

### ปัญหา: Table doesn't exist

**วิธีแก้:**
รันสคริปต์ init_db.js:
```bash
node scripts/init_db.js
```

### ปัญหา: Port 3001 already in use

**วิธีแก้:**
เปลี่ยน PORT ในไฟล์ `.env` เป็นค่าอื่น เช่น `3002`







