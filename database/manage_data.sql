-- ================================
-- สคริปต์สำหรับจัดการข้อมูล FIND FIND
-- ================================

USE booking_restaurant;

-- ================================
-- 1. สร้าง Admin User
-- ================================
-- หมายเหตุ: Password ต้องเข้ารหัสด้วย bcrypt ก่อน
-- สำหรับตอนนี้ใช้วิธีสร้างผ่าน API แทน (ดูด้านล่าง)

-- ถ้าต้องการสร้างโดยตรงใน SQL (ไม่แนะนำ - password ไม่ได้เข้ารหัส):
-- INSERT INTO users (username, email, password, phone, role) VALUES
-- ('admin', 'admin@findfind.com', 'admin123', '0812345678', 'admin');

-- ================================
-- 2. เพิ่มร้านอาหารเพิ่มเติม
-- ================================

-- ดูร้านที่มีอยู่ก่อน
SELECT * FROM restaurants;

-- เพิ่มร้านอาหารใหม่ (ถ้าต้องการ)
INSERT INTO restaurants (name, description, open_time, close_time, image) VALUES
('Korean BBQ House', 'ร้านบาร์บีคิวเกาหลีสุดฮิต เนื้อคุณภาพดี พร้อมบรรยากาศสไตล์เกาหลี', '11:00:00', '23:00:00', NULL),
('Vegetarian Paradise', 'ร้านอาหารเจและมังสวิรัติ สุขภาพดี สด สะอาด ปลอดภัย', '09:00:00', '20:00:00', NULL),
('Seafood Deluxe', 'ร้านอาหารทะเลสดๆ จากท่าเรือ ราคาเป็นกันเอง บรรยากาศริมน้ำ', '10:00:00', '22:00:00', NULL);

-- ================================
-- 3. ดูข้อมูลทั้งหมด
-- ================================

-- ดูผู้ใช้ทั้งหมด (ไม่แสดง password)
SELECT id, username, email, phone, role, created_at FROM users ORDER BY id DESC;

-- ดูร้านอาหารทั้งหมด
SELECT id, name, description, open_time, close_time, image, created_at FROM restaurants ORDER BY id DESC;

-- ดูการจองทั้งหมดพร้อมข้อมูลเพิ่มเติม
SELECT 
    b.id AS booking_id,
    b.reserve_date,
    b.reserve_time,
    b.people_count,
    b.status,
    u.username AS customer_name,
    u.email AS customer_email,
    r.name AS restaurant_name,
    b.created_at
FROM bookings b
LEFT JOIN users u ON b.user_id = u.id
LEFT JOIN restaurants r ON b.restaurant_id = r.id
ORDER BY b.created_at DESC;

-- ================================
-- 4. สถานะของฐานข้อมูล
-- ================================

-- นับจำนวนข้อมูล
SELECT 
    (SELECT COUNT(*) FROM users) AS total_users,
    (SELECT COUNT(*) FROM users WHERE role = 'admin') AS total_admins,
    (SELECT COUNT(*) FROM restaurants) AS total_restaurants,
    (SELECT COUNT(*) FROM bookings) AS total_bookings,
    (SELECT COUNT(*) FROM bookings WHERE status = 'pending') AS pending_bookings,
    (SELECT COUNT(*) FROM bookings WHERE status = 'approved') AS approved_bookings;
