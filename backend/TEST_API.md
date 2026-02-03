# คู่มือการทดสอบ API ด้วย Postman

## การตั้งค่า Postman

### 1. สร้าง Request ใหม่

1. เปิด Postman
2. สร้าง New Request
3. เลือก Method: **POST**
4. ใส่ URL: `http://localhost:3001/api/auth/register`

### 2. ตั้งค่า Headers

ไปที่แท็บ **Headers** และเพิ่ม:
```
Content-Type: application/json
```

### 3. ตั้งค่า Body

ไปที่แท็บ **Body**:
1. เลือก **raw**
2. เลือก **JSON** (จาก dropdown)
3. ใส่ข้อมูลตัวอย่าง:

```json
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "test1234",
  "phone": "0812345678"
}
```

### 4. ส่ง Request

กดปุ่ม **Send** และดูผลลัพธ์

## Endpoints สำหรับทดสอบ

### Register
- **Method**: POST
- **URL**: `http://localhost:3001/api/auth/register`
- **Body**:
```json
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "test1234",
  "phone": "0812345678"
}
```

### Login
- **Method**: POST
- **URL**: `http://localhost:3001/api/auth/login`
- **Body**:
```json
{
  "email": "test@example.com",
  "password": "test1234"
}
```

### Test Database
- **Method**: GET
- **URL**: `http://localhost:3001/api/test-db`

### API Info
- **Method**: GET
- **URL**: `http://localhost:3001/api`

## ตรวจสอบ Console Log

เมื่อส่ง request จาก Postman ให้ดูที่ **console ของ backend server** จะเห็น:

```
📥 2024-01-01T00:00:00.000Z - POST /api/auth/register
   Body: {
     "username": "testuser",
     "email": "test@example.com",
     ...
   }

🔐 Auth Route: POST /register

🔵 ===== REGISTER REQUEST =====
📦 Full request body: { ... }
📝 Extracted data: { ... }
```

## การแก้ไขปัญหา

### ถ้าไม่เห็น log ใน console
- ตรวจสอบว่า backend server ทำงานอยู่
- ตรวจสอบว่า request ถูกส่งไปที่ URL ที่ถูกต้อง

### ถ้าได้ error 400
- ตรวจสอบว่า Body เป็น JSON format
- ตรวจสอบว่า Content-Type header เป็น application/json
- ตรวจสอบว่ามีข้อมูลครบถ้วน (username, email, password)

### ถ้าได้ error 500
- ดู error message ใน console
- ตรวจสอบว่า database ทำงานอยู่
- ตรวจสอบว่า tables ถูกสร้างแล้ว







