# 📧 Email Integration

> เชื่อมต่ออีเมลเพื่อรับ/ส่งอีเมลและสร้างแผนงาน

---

## 📋 สารบัญ

1. [ภาพรวม](#-ภาพรวม)
2. [คุณสมบัติ](#-คุณสมบัติ)
3. [วิธีใช้งาน](#-วิธีใช้งาน)
4. [การตั้งค่า](#-การตั้งค่า)
5. [ตัวอย่าง](#-ตัวอย่าง)

---

## 🎯 ภาพรวม

Email Integration ใน MyDesk ช่วยให้คุณ:

1. **รับอีเมล** — แสดงอีเว้นต์/นัดหมายจากอีเมล
2. **สร้างแผนงาน** — แปลงอีเมลเป็นงาน/แผนอัตโนมัติ
3. **ส่งอีเมล** — ส่งแผนงานกลับทางอีเมล
4. **จัดการ** — ติดตามสถานะแผนงาน

---

## ✨ คุณสมบัติ

### Email Providers

| Provider | สถานะ | หมายเหตุ |
|----------|-------|---------|
| Gmail | ✅ รองรับ | ต้อง OAuth |
| Outlook | ✅ รองรับ | ต้อง OAuth |
| Yahoo Mail | ✅ รองรับ | ต้อง OAuth |
| IMAP | ✅ รองรับ | ตั้งค่าเอง |

### Features

| ฟีเจอร์ | สถานะ | รายละเอียด |
|---------|-------|-----------|
| รับอีเมล | ✅ | ดึงจาก inbox |
| แสดงผล | ✅ | แสดงเป็นรายการ |
| สร้างแผนงาน | ✅ | แปลงอีเมลเป็น plan |
| ส่งอีเมล | ✅ | ส่งแผนงานกลับ |
| จัดการ附件 | ✅ | ดู/ดาวน์โหลด |
| Auto-classify | ✅ | จัดหมวดอัตโนมัติ |

---

## 🔧 วิธีใช้งาน

### 1. เชื่อมต่ออีเมล

```
ตั้งค่า → Email Integration → เพิ่มบัญชีอีเมล
├── เลือก Provider (Gmail/Outlook/Yahoo)
├── กด "เชื่อมต่อ"
├── เข้าสู่ระบบ Google/Microsoft
└── อนุญาตให้เข้าถึงอีเมล
```

### 2. รับอีเมล

เมื่อมีอีเมลเข้ามา ระบบจะ:

1. **ดึงอีเมล** จาก inbox
2. **วิเคราะห์เนื้อหา** — จัดหมวดหมู่ (meeting/task/invoice/etc.)
3. **แสดงผล** — ในหน้า Email Integration
4. **สร้างแผนงาน** (ถ้าเปิด auto-create)

### 3. สร้างแผนงานจากอีเมล

```
อีเมลเข้า: "ประชุมทีมวันศุกร์ 14:00 น."
│
├── ระบบวิเคราะห์:
│   ├── Category: meeting
│   ├── Priority: medium
│   ├── Deadline: วันศุกร์
│   └── Action items: ["เตรียม presentation", "ส่งรายงาน"]
│
└── สร้าง Plan อัตโนมัติ:
    ├── Title: "ประชุมทีม"
    ├── Due Date: วันศุกร์
    ├── Subtasks: ["เตรียม presentation", "ส่งรายงาน"]
    └── Status: todo
```

### 4. ส่งแผนงานกลับ

```
เลือก Plan → กด "ส่งอีเมล"
├── กรอกอีเมลผู้รับ
├── แก้ไขข้อความ (ถ้าต้องการ)
└── กด "ส่ง"
```

---

## ⚙️ การตั้งค่า

### Email Account Settings

| ตั้งค่า | คำอธิบาย | ค่าเริ่มต้น |
|--------|---------|------------|
| Sync Enabled | เปิด/ปิดการ sync | true |
| Sync Interval | ความถี่ (นาที) | 5 |
| Auto Create Plan | สร้าง plan อัตโนมัติ | false |
| Auto Parse Attachments | วิเคราะห์附件 | false |
| Ignored Senders | อีเมลที่ไม่สนใจ | [] |

### Email Plan Settings

| ตั้งค่า | คำอธิบาย | ค่าเริ่มต้น |
|--------|---------|------------|
| Reply to Email | ตอบกลับอีเมลเดิม | true |
| Send Updates | ส่งอัปเดตสถานะ | true |

---

## 💡 ตัวอย่าง

### ตัวอย่าง 1: ประชุมทีม

```
📥 อีเมลเข้า: "ประชุมทีมวันศุกร์ 14:00 น."
│
├── ระบบวิเคราะห์:
│   ├── From: boss@company.com
│   ├── Subject: ประชุมทีม
│   ├── Category: meeting
│   ├── Priority: high
│   └── Deadline: 2026-08-28
│
└── สร้าง Plan:
    ├── 📋 ประชุมทีม
    ├── 📅 28 ส.ค. 2569 14:00 น.
    ├── 🟠 Priority: สูง
    └── ☑️ Subtasks:
        ├── เตรียม presentation
        ├── ส่งรายงาน
        └── จองห้องประชุม
```

### ตัวอย่าง 2: Invoice

```
📥 อีเมลเข้า: "ใบแจ้งหนี้ค่าไฟเดือนสิงหาคม"
│
├── ระบบวิเคราะห์:
│   ├── From: electricity@provider.com
│   ├── Subject: ใบแจ้งหนี้
│   ├── Category: invoice
│   ├── Amount: 1,500 บาท
│   └── Due Date: 2026-09-15
│
└── สร้าง Plan:
    ├── 📋 จ่ายค่าไฟ
    ├── 💰 1,500 บาท
    ├── 📅 15 ก.ย. 2569
    └── 🟡 Priority: ปานกลาง
```

### ตัวอย่าง 3: Task Assignment

```
📥 อีเมลเข้า: "มอบหมายงาน: ส่งรายงาน Q3"
│
├── ระบบวิเคราะห์:
│   ├── From: manager@company.com
│   ├── Subject: มอบหมายงาน
│   ├── Category: task
│   ├── Priority: high
│   └── Deadline: 2026-09-30
│
└── สร้าง Plan:
    ├── 📋 ส่งรายงาน Q3
    ├── 📅 30 ก.ย. 2569
    ├── 🔴 Priority: สูง
    └── ☑️ Subtasks:
        ├── รวบรวมข้อมูล
        ├── วิเคราะห์
        ├── เขียนรายงาน
        └── ส่งผู้จัดการ
```

---

## 🔐 ความปลอดภัย

### สิ่งที่ป้องกัน

1. **OAuth Token** — เก็บแบบ encrypted
2. **Scope** — ขอสิทธิ์แค่อ่าน/ส่งอีเมล
3. **No Password** — ไม่เก็บรหัสผ่าน
4. **Revoke Access** — เพิกถอนได้ตลอดเวลา

### Best Practices

1. **ใช้ OAuth** — อย่าเก็บรหัสผ่าน
2. **จำกัด Scope** — ขอแค่ที่จำเป็น
3. **ตรวจสอบเป็นระยะ** — ดูว่าใครเข้าถึงได้
4. ** revoke เมื่อเลิกใช้** — เพิกถอน token

---

## 📊 API Reference

### Store: useEmailStore

```typescript
// Email Accounts
addEmailAccount(account) → string
updateEmailAccount(id, updates)
removeEmailAccount(id)

// Messages
addMessage(message) → string
updateMessage(id, updates)
markAsRead(id)
archiveMessage(id)
deleteMessage(id)
starMessage(id)

// Plans
createPlanFromEmailMessage(emailId, parsedContent, createdBy) → string
updatePlan(id, updates)
updatePlanStatus(id, status)
completePlan(id)
deletePlan(id)

// Queries
getUnreadCount(accountId?) → number
getMessagesByAccount(accountId) → EmailMessage[]
getPlansByStatus(status) → EmailPlan[]
getActivePlans() → EmailPlan[]
```

### Helper Functions

```typescript
// สร้าง Plan จากอีเมล
createPlanFromEmail(email, parsedContent, createdBy)

// แสดงตัวอย่างอีเมล
formatEmailPreview(email, maxLength)

// แสดงเวลาที่ผ่านมา
getTimeAgo(dateString)
```

---

## 🔄 Integration Flow

```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│  Email      │    │   MyDesk     │    │   User      │
│  Provider   │    │   System     │    │   Interface │
└──────┬──────┘    └──────┬───────┘    └──────┬──────┘
       │                  │                   │
       │  1. Sync Email   │                   │
       │─────────────────>│                   │
       │                  │                   │
       │                  │  2. Parse Content │
       │                  │──────────────────>│
       │                  │                   │
       │                  │  3. Create Plan   │
       │                  │──────────────────>│
       │                  │                   │
       │                  │  4. Show in UI    │
       │                  │──────────────────>│
       │                  │                   │
       │                  │  5. User Action   │
       │                  │<──────────────────│
       │                  │                   │
       │  6. Send Email   │                   │
       │<─────────────────│                   │
       │                  │                   │
```

---

*อัปเดตล่าสุด: 23 สิงหาคม 2569*
