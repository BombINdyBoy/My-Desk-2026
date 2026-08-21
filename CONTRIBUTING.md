# 🤝 CONTRIBUTING.md - คู่มือการมีส่วนร่วม

> วิธีการมีส่วนร่วมในการพัฒนา MyDesk

---

## 🚀 เริ่มต้น

### 1. Fork โปรเจกต์
```bash
git clone https://github.com/your-username/mydesk.git
cd mydesk
```

### 2. ติดตั้ง Dependencies
```bash
npm install --legacy-peer-deps
```

### 3. สร้าง Branch ใหม่
```bash
git checkout -b feature/your-feature-name
```

### 4. รัน Development Server
```bash
npm run dev
```

---

## 📋 กฎระเบียบ

### Branch Naming
```
feature/ชื่อฟีเจอร์     - สำหรับฟีเจอร์ใหม่
fix/ชื่อbug            - สำหรับแก้ไข bug
refactor/ชื่อไฟล์      - สำหรับ refactor
docs/ชื่อเอกสาร        - สำหรับเอกสาร
```

### Commit Message
```
feat: เพิ่มฟีเจอร์ drag-and-drop reschedule
fix: แก้ไข bug ปฏิทินแสดงวันผิด
refactor: แยก FilterPanel เป็น component
docs: เพิ่ม AI_GUIDE.md
```

### Code Style
- ใช้ TypeScript สำหรับทุกไฟล์
- ใช้ Tailwind CSS สำหรับ styling
- ใช้ hooks กับ function components เท่านั้น
- ไม่ใช้ class components

---

## ✅ Checklist ก่อน Pull Request

- [ ] TypeScript ผ่าน: `npx tsc --noEmit`
- [ ] ไม่มี console.error ใน Preview
- [ ] UI แสดงถูกต้องในทุกขนาดจอ
- [ ] ข้อมูล persist ถูกต้อง
- [ ] ไม่มี memory leak
- [ ] ใช้ hooks ถูกต้อง
- [ ] เพิ่ม comment สำหรับ logic ซับซ้อน

---

## 📝 Pull Request Template

```markdown
## คำอธิบาย
- [ ] ฟีเจอร์ใหม่
- [ ] Bug fix
- [ ] Refactor
- [ ] เอกสาร

## การเปลี่ยนแปลง
- 

## วิธีทดสอบ
1. 
2. 
3. 

## Screenshots (ถ้ามี)
```

---

*อัปเดตล่าสุด: 20 สิงหาคม 2569*
