# 🖥️ MyDesk

> **Personal Productivity & Family Finance App** — แอปพลิเคชันจัดการชีวิตส่วนตัวและครอบครัว

![MyDesk](https://img.shields.io/badge/MyDesk-v1.1.0-purple)
![Electron](https://img.shields.io/badge/Electron-31-blue)
![React](https://img.shields.io/badge/React-18-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178c6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38bdf8)

---

## 📸 ฟีเจอร์หลัก

### 🗓️ ปฏิทิน
- ดูแบบเดือน/สัปดาห์/วัน, drag-to-select, multi-select
- คลิกวันว่าง → สร้าง โน๊ต/นัดหมาย/งาน/รายรับ/รายจ่าย/เงินเก็บ
- คลิกวันที่มีอีเว้นต์ → ActionChoiceModal (เพิ่ม/แก้ไข/ยกเลิกวัน)

### 💰 การเงิน
- สมุดบัญชีการเงิน + รายการเดินบัญชี
- กราฟรายวัน + กราฟสัดส่วนผู้ออม
- บัญชีแยกประเภท (ส่วนตัว/ร่วม/เป้าหมาย)

### 🏦 บัญชีส่วนตัว
- บัญชีธนาคาร + เงินสด + บัตรเครดิต + กระเป๋าเงินออนไลน์
- เงินตราต่างประเทศ + คริปโต
- ธนาคาก dropdown 14 ธนาคากไทย พร้อม emoji logo

### 🤝 บัญชีร่วม
- บัญชีครอบครัว (เงินหมุนเวียน/เงินเก็บ/ทริป/การศึกษาลูก)
- เลือกสมาชิกผู้ใช้งานร่วม
- สิทธิ์การใช้งาน (เจ้าของ/ร่วม/ลูก/บัตรเสริม)

### 🤖 LINE Bot
- สั่งงานผ่านข้อความภาษาไทยสั้นๆ
- บันทึกรายรับ/รายจ่าย/โอนเงิน/ดูยอดเงิน/ประวัติ
- บันทึกโน๊ต/นัดหมาย/งาน
- รองรับทั้งตัวเลขและคำไทย

### 🛡️ ระบบสิทธิ์
- 3 ระดับสิทธิ์: เจ้าของ/สมาชิก/ลูก
- แยกข้อมูลส่วนตัวและส่วนรวม

### 📧 Email Integration
- รับอีเมลและสร้างแผนงานอัตโนมัติ
- ส่งแผนงานกลับทางอีเมล

### 🏦 Bank Sync
- Import CSV จากแอพธนาคาร
- Auto-categorize ธุรกรรม

### 🎛️ ตั้งค่า
- ธีม (dark/light), ภาษา (TH/EN)
- โหมดนำทาง (dock auto-hide)
- ความหนาแน่น, นาฬิกา, วันเริ่มสัปดาห์

---

## 🚀 เริ่มต้นใช้งาน

### วิธีที่ 1: ติดตั้งจาก Release (แนะนำ)

ดาวน์โหลดไฟล์ติดตั้งตามระบบปฏิบัติการ:

| ระบบปฏิบัติการ | ลิงก์ดาวน์โหลด |
|--------------|----------------|
| Windows | [MyDesk-Setup.exe](https://github.com/your-username/mydesk/releases/latest) |
| macOS | [MyDesk.dmg](https://github.com/your-username/mydesk/releases/latest) |
| Linux | [MyDesk.AppImage](https://github.com/your-username/mydesk/releases/latest) |

### วิธีที่ 2: ติดตั้งจาก Source Code

```bash
# 1. Clone
git clone https://github.com/your-username/mydesk.git
cd mydesk

# 2. ติดตั้ง dependencies
npm install --legacy-peer-deps

# 3. คัดลอกไฟล์ env
cp .env.example .env.local

# 4. รัน development
npm run dev
```

### วิธีที่ 3: ติดตั้งบน Android (PWA)

```bash
# Build สำหรับ PWA
npm run build

# Deploy ขึ้น Vercel/Netlify
# เปิด Chrome บน Android → เข้าเว็บ
# กด ⋮ → "เพิ่มลงหน้าจอหลัก"
```

---

## 📚 เอกสารทั้งหมด

| เอกสาร | คำอธิบาย |
|--------|---------|
| 📖 [คู่มือติดตั้ง](INSTALL.md) | ติดตั้งและรันโปรเจกต์อย่างละเอียด |
| 📋 [แผนการ Implement](IMPLEMENTATION_PLAN.md) | แผนงานและฟีเจอร์ทั้งหมด |
| 🗺️ [Roadmap](ROADMAP.md) | แผนการพัฒนาระยะยาว |
| 🏗️ [สถาปัตยกรรมระบบ](ARCHITECTURE.md) | โครงสร้างและข้อมูลไหลในระบบ |
| 🛡️ [ระบบสิทธิ์](PERMISSIONS.md) | ระบบสิทธิ์การเข้าถึงข้อมูล |
| 📧 [Email Integration](EMAIL_INTEGRATION.md) | การเชื่อมต่ออีเมล |
| 🏦 [Bank Sync](BANK_SYNC.md) | การเชื่อมต่อธนาคาร |

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript |
| Styling | Tailwind CSS |
| State | Zustand |
| Desktop | Electron 31 |
| Database | SQLite (better-sqlite3) |
| Build | Vite + electron-builder |
| Icons | Lucide React |
| Charts | Recharts |
| PWA | vite-plugin-pwa |

---

## 📂 โครงสร้างโปรเจกต์

```
mydesk/
├── electron/          # Electron main process
├── src/
│   ├── components/    # UI components
│   │   ├── calendar/  # Calendar views
│   │   ├── common/    # Shared components
│   │   ├── finance/   # Finance components
│   │   ├── layout/    # Layout components
│   │   └── records/   # Record components
│   ├── core/
│   │   ├── data/      # Static data (Thai banks)
│   │   ├── linebot/   # LINE Bot integration
│   │   ├── store/     # Zustand stores
│   │   ├── types/     # TypeScript types
│   │   └── utils/     # Utilities
│   ├── pages/         # Page components
│   └── i18n/          # Translations
├── android/           # Capacitor Android
├── public/            # Static assets
├── start.sh           # Quick start (Linux/macOS)
└── start.bat          # Quick start (Windows)
```

---

## 📄 ลิขสิทธิ์

© 2026 MyDesk. สงวนลิขสิทธิ์ทุกประการ.
