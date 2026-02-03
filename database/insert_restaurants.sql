-- เพิ่มข้อมูลร้านอาหารตัวอย่างพร้อมรูปภาพ
-- ใช้ไฟล์นี้เพื่อ insert ข้อมูลลง database

USE booking_restaurant;

-- ลบข้อมูลเก่า (ถ้ามี)
DELETE FROM restaurants;

-- เพิ่มร้านอาหาร 3 ร้าน
INSERT INTO restaurants (name, description, open_time, close_time, image) VALUES
('ร้านอาหารไทยต้นตำรับ', 'อาหารไทยรสชาติดั้งเดิม บรรยากาศอบอุ่นสไตล์ไทยโมเดิร์น เมนูแนะนำ: แกงเขียวหวาน, ต้มยำกุ้ง, ผัดไทย', '10:00:00', '22:00:00', 'uploads/thai_restaurant.png'),
('Sakura Japanese Restaurant', 'ร้านอาหารญี่ปุ่นสไตล์มินิมอล บริการซูชิและซาชิมิคุณภาพพรีเมียม บรรยากาศเซน', '11:00:00', '23:00:00', 'uploads/japanese_restaurant.png'),
('La Bella Italia Bistro', 'ร้านอาหารอิตาเลียนสไตล์รัสติก พาสต้าสดทำทุกวัน พิซซ่าเตาดิน บรรยากาศโรแมนติก', '12:00:00', '21:00:00', 'uploads/italian_restaurant.png');

-- แสดงข้อมูลที่เพิ่มไปแล้ว
SELECT * FROM restaurants;
