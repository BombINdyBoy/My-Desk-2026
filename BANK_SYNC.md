# 🏦 Bank Sync

> เชื่อมต่อข้อมูลธนาคารและกระเป๋าเงินอิเล็กทรอนิกส์

---

## 📋 สารบัญ

1. [ภาพรวม](#-ภาพรวม)
2. [คุณสมบัติ](#-คุณสมบัติ)
3. [วิธีใช้งาน](#-วิธีใช้งาน)
4. [ธนาคารที่รองรับ](#-ธนาคารที่รองรับ)
5. [ตัวอย่าง](#-ตัวอย่าง)

---

## 🎯 ภาพรวม

Bank Sync ใน MyDesk ช่วยให้คุณ:

1. **Import ข้อมูล** — จากแอพธนาคาร (CSV)
2. **Parse SMS** — อ่านข้อความธนาคารอัตโนมัติ
3. **จัดหมวดธุรกรรม** — แยกประเภทอัตโนมัติ
4. **ติดตามยอดเงิน** — อัปเดตยอดคงเหลือ

---

## ✨ คุณสมบัติ

### Sync Methods

| วิธี | สถานะ | รายละเอียด |
|------|-------|-----------|
| CSV Import | ✅ | Export จากแอพธนาคาร → Import เข้าแอพ |
| SMS Parser | ✅ | อ่านข้อความธนาคารอัตโนมัติ |
| OCR Screenshot | 🔜 | ถ่ายรูปสลิป → แยกข้อมูล |

### Features

| ฟีเจอร์ | สถานะ | รายละเอียด |
|---------|-------|-----------|
| Auto-categorize | ✅ | จัดหมวดธุรกรรมอัตโนมัติ |
| Transaction matching | ✅ | จับคู่กับบัญชีในแอพ |
| Balance tracking | ✅ | ติดตามยอดเงินคงเหลือ |
| Multi-account | ✅ | หลายบัญชีธนาคาร |
| Export CSV | ✅ | ส่งออกข้อมูล |

---

## 🔧 วิธีใช้งาน

### วิธีที่ 1: Import CSV (แนะนำ)

```
1. เข้าแอพธนาคาร → ดาวน์โหลด Statement (CSV)
2. เปิด MyDesk → การเงิน → Import CSV
3. เลือกไฟล์ CSV
4. ระบบจัดหมวดอัตโนมัติ
5. ยืนยันข้อมูล
6. เสร็จ!
```

### วิธีที่ 2: SMS Parser

```
1. เปิด MyDesk → ตั้งค่า → Bank Sync
2. เพิ่มบัญชีธนาคาร
3. ระบุหมายเลขที่ส่ง SMS
4. เมื่อ SMS เข้า → ระบบอ่านอัตโนมัติ
5. ยืนยันธุรกรรม
```

### วิธีที่ 3: Manual Entry

```
1. เปิด MyDesk → การเงิน → เพิ่มรายการ
2. กรอกข้อมูลธุรกรรม
3. บันทึก
```

---

## 🏦 ธนาคารที่รองรับ

### SMS Parser

| ธนาคาร | รูปแบบ SMS | สถานะ |
|--------|-----------|-------|
| 🟦 กสิกรไทย | โอนเข้า/ออก + คงเหลือ | ✅ |
| 🟪 ไทยพาณิชย์ | SCB + หักเงิน | ✅ |
| 🟥 กรุงเทพ | BBL + จ่ายเงิน | ✅ |
| 🟩 กรุงไทย | KTB + เงินเข้า/ออก | ✅ |

### CSV Import

| ธนาคาร | รูปแบบ CSV | สถานะ |
|--------|-----------|-------|
| 🟦 กสิกรไทย | วันที่,รายละเอียด,จำนวนเงิน,ประเภท | ✅ |
| 🟪 ไทยพาณิชย์ | วันที่,รายการ,เดบิต,เครดิต | ✅ |
| 🟥 กรุงเทพ | วันที่,รายละเอียด,ฝาก,ถอน | ✅ |
| 🟩 กรุงไทย | วันที่,รายการ,จำนวนเงิน | ✅ |
| 🔴 ออมสิน | วันที่,รายการ,เงินเข้า,เงินออก | ✅ |
| 🟠 กรุงศรี | วันที่,รายละเอียด,จำนวนเงิน | ✅ |

### E-Wallets

| กระเป๋าเงิน | วิธี | สถานะ |
|-------------|------|-------|
| TrueMoney Wallet | CSV/SMS | ✅ |
| Rabbit LINE Pay | CSV | ✅ |
| ShopeePay | CSV | ✅ |
| GrabPay | CSV | ✅ |

---

## 📄 ตัวอย่าง CSV

### รูปแบบ CSV สำหรับ Import

```csv
วันที่,เวลา,รายละเอียด,จำนวนเงิน,ประเภท,อ้างอิง
2026-08-23,09:00,เงินเดือน,25000,รายรับ,SAL-001
2026-08-23,12:30,ค่าอาหาร,150,รายจ่าย,FD-001
2026-08-23,14:00,โอนเข้าบัญชี,5000,รายรับ,TR-001
2026-08-23,16:00,ค่าเดินทาง,100,รายจ่าย,TR-002
```

### ตัวอย่าง SMS

```
กสิกรไทย: โอนเข้า 25,000 บาท คงเหลือ 45,000 บาท
SCB: หักเงิน 1,500 บาท คงเหลือ 23,500 บาท
BBL: จ่ายเงิน 85 บาท คงเหลือ 4,915 บาท
```

---

## 💡 ตัวอย่างการใช้งาน

### ตัวอย่าง 1: Import Statement

```
📥 Import CSV: statement_aug2026.csv
│
├── ระบบอ่าน CSV:
│   ├── วันที่: 2026-08-23
│   ├── รายละเอียด: เงินเดือน
│   ├── จำนวนเงิน: 25,000 บาท
│   └── ประเภท: รายรับ
│
├── จัดหมวดอัตโนมัติ:
│   ├── "เงินเดือน" → รายรับ
│   ├── "ค่าอาหาร" → รายจ่าย
│   └── "โอนเข้า" → รายรับ
│
└── บันทึก:
    ├── ✅ บันทึก 5 รายการ
    ├── 📊 รายรับ: 30,000 บาท
    └── 📉 รายจ่าย: 2,500 บาท
```

### ตัวอย่าง 2: SMS Parser

```
📱 SMS เข้า: "กสิกรไทย: โอนเข้า 1,000 บาท คงเหลือ 11,000 บาท"
│
├── ระบบอ่าน SMS:
│   ├── ธนาคาร: กสิกรไทย
│   ├── ประเภท: โอนเข้า
│   ├── จำนวนเงิน: 1,000 บาท
│   └── ยอดคงเหลือ: 11,000 บาท
│
└── บันทึก:
    ├── ✅ บันทึกธุรกรรม
    ├── 📅 23 ส.ค. 2569 09:00
    └── 💰 ยอดคงเหลือ: 11,000 บาท
```

### ตัวอย่าง 3: Auto-categorize

```
📄 CSV: "ค่าอาหาร แกงเขียวหวาน 150 บาท"
│
├── ระบบจัดหมวด:
│   ├── keyword: "ค่าอาหาร" → อาหาร
│   ├── keyword: "แกง" → อาหาร
│   └── keyword: "บาท" → ธุรกรรมไทย
│
└── ผลลัพธ์:
    ├── หมวด: อาหาร 🍜
    ├── จำนวน: 150 บาท
    └── ประเภท: รายจ่าย
```

---

## 🔐 ความปลอดภัย

### สิ่งที่ป้องกัน

1. **ไม่เก็บรหัสผ่าน** — ใช้ OAuth หรือ CSV
2. **ไม่เชื่อมต่อตรง** — ไม่ดึงข้อมูลจากแอพธนาคารโดยตรง
3. **User Control** — ผู้ใช้ต้อง Import เอง
4. **Local Storage** — ข้อมูลเก็บในเครื่อง

### Best Practices

1. **ใช้ CSV Import** — วิธีที่ปลอดภัยที่สุด
2. **ตรวจสอบข้อมูล** — ก่อนยืนยันธุรกรรม
3. **เก็บ Statement** — เก็บไฟล์ CSV ไว้เป็นหลักฐาน
4. **ไม่แชร์** — อย่าส่งข้อมูลบัญชีให้คนอื่น

---

## 📊 API Reference

### Store: useBankSyncStore

```typescript
// Bank Accounts
addBankAccount(account) → string
updateBankAccount(id, updates)
removeBankAccount(id)

// Wallet Accounts
addWalletAccount(wallet) → string
updateWalletAccount(id, updates)
removeWalletAccount(id)

// SMS Parsing
parseAndStoreSMS(bankAccountId, smsMessage) → SyncedTransaction | null

// CSV Import
importCSVData(bankAccountId, csvContent) → SyncedTransaction[]

// Transaction Management
confirmTransaction(transactionId)
rejectTransaction(transactionId)
matchToPersonalAccount(transactionId, personalAccountId, subAccountId)

// Sync Management
toggleSync(bankAccountId, enabled)
updateSyncStatus(bankAccountId, status, error?)

// Queries
getPendingTransactions() → SyncedTransaction[]
getTransactionsForAccount(bankAccountId) → SyncedTransaction[]
getUnmatchedTransactions() → SyncedTransaction[]
```

### Helper Functions

```typescript
// Parse SMS
parseSMSMessage(message, bankId) → parsed data

// Parse CSV
parseCSVTransactions(csvContent, bankId) → transactions[]

// Parse Thai amount
parseThaiAmount(text) → number

// Generate CSV template
generateCSVTemplate() → string
```

---

## 🔄 Integration Flow

```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│  Bank App   │    │   MyDesk     │    │   User      │
│  / SMS      │    │   System     │    │   Interface │
└──────┬──────┘    └──────┬───────┘    └──────┬──────┘
       │                  │                   │
       │  1. Export CSV   │                   │
       │─────────────────>│                   │
       │  (or SMS arrives)│                   │
       │                  │                   │
       │                  │  2. Parse Data    │
       │                  │──────────────────>│
       │                  │                   │
       │                  │  3. Auto-categorize│
       │                  │──────────────────>│
       │                  │                   │
       │                  │  4. Show in UI    │
       │                  │──────────────────>│
       │                  │                   │
       │                  │  5. User Confirm  │
       │                  │<──────────────────│
       │                  │                   │
       │                  │  6. Update Balance│
       │                  │──────────────────>│
       │                  │                   │
```

---

## 🛠️ Troubleshooting

### ปัญหาที่พบบ่อย

| ปัญหา | สาเหตุ | วิธีแก้ |
|--------|-------|--------|
| Import CSV ไม่ได้ | รูปแบบไฟล์ไม่ถูกต้อง | ตรวจสอบ encoding (UTF-8) |
| SMS Parser ไม่ทำงาน | รูปแบบ SMS ไม่ตรง | ตรวจสอบ bankId |
| ยอดเงินไม่ตรง | ธุรกรรมซ้ำ | ตรวจสอบ transaction matching |
| จัดหมวดผิด | คำสำคัญไม่ตรง | เพิ่ม keyword ใน auto-categorize |

---

*อัปเดตล่าสุด: 23 สิงหาคม 2569*
