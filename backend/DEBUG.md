# คู่มือ Debug Register/Login

## ✅ Database ทำงานปกติ
จากการทดสอบด้วย `test_insert.js` พบว่า:
- Database connection ทำงานได้
- การ insert ข้อมูลทำงานได้
- ตาราง users มีอยู่และพร้อมใช้งาน

## 🔍 ปัญหาที่เป็นไปได้

### 1. Request ไม่มาถึง Backend

**ตรวจสอบ:**
- Backend server ทำงานอยู่หรือไม่ (ดูที่ terminal)
- URL ที่ใช้ถูกต้องหรือไม่: `http://localhost:3001/api/auth/register`
- Method เป็น POST หรือไม่

**วิธีตรวจสอบ:**
1. เปิด Postman
2. สร้าง Request ใหม่
3. Method: **POST**
4. URL: `http://localhost:3001/api/auth/register`
5. Headers: `Content-Type: application/json`
6. Body (raw JSON):
```json
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "test1234",
  "phone": "0812345678"
}
```

### 2. ดู Console Log

เมื่อส่ง request จาก Postman ให้ดูที่ **terminal ที่รัน backend server** จะเห็น:

```
📥 2024-12-12T10:52:57.000Z - POST /api/auth/register
   Body: {
     "username": "testuser",
     ...
   }

🔐 Auth Route: POST /register

🔵 ===== REGISTER REQUEST =====
📦 Full request body: { ... }
📝 Extracted data: { ... }
```

**ถ้าไม่เห็น log นี้** = Request ไม่มาถึง backend

### 3. ตรวจสอบ Response

ใน Postman จะเห็น Response:
- **Status**: 200, 201, 400, 500
- **Body**: ข้อความตอบกลับ

### 4. ทดสอบด้วย curl (ถ้ามี)

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"testuser\",\"email\":\"test@example.com\",\"password\":\"test1234\",\"phone\":\"0812345678\"}"
```

## 📋 Checklist

- [ ] Backend server ทำงานอยู่ (ดูที่ terminal)
- [ ] URL ถูกต้อง: `http://localhost:3001/api/auth/register`
- [ ] Method เป็น POST
- [ ] Headers มี `Content-Type: application/json`
- [ ] Body เป็น JSON format
- [ ] ดู console log ใน terminal
- [ ] ตรวจสอบ Response ใน Postman

## 🐛 ถ้ายังไม่ทำงาน

1. **คัดลอก console log ทั้งหมด** ที่เห็นเมื่อส่ง request
2. **คัดลอก Response จาก Postman** (Status + Body)
3. **บอกว่าเห็น log อะไรบ้าง** ใน console







