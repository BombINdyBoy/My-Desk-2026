# 🖥️ MyDesk

> **Personal Productivity & Family Finance App** — แอปพลิเคชันจัดการชีวิตส่วนตัวและครอบครัว

![MyDesk](https://img.shields.io/badge/MyDesk-v1.0.0-purple)
![Electron](https://img.shields.io/badge/Electron-31-blue)
![React](https://img.shields.io/badge/React-18-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178c6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38bdf8)

---

## 📸 ฟีเจอร์หลัก

- 📅 **ปฏิทิน** — ดูแบบเดือน/สัปดาห์/วัน, drag-to-select, multi-select
- 📝 **รายการ Multi-function** — เหตุการณ์, งาน, การเงิน, บันทึก, แจ้งเตือน, เป้าหมาย
- 💰 **การเงิน** — สมุดบัญชี, คำนวณดอกเบี้ย, ติดตามเป้าหมายออมเงิน
- 🔔 **แจ้งเตือน** — ตั้งเวลา, ซ้ำรายวัน/รายสัปดาห์/รายเดือน
- 👤 **Social Login** — Google, LINE, Facebook, TikTok
- 🎛️ **ตั้งค่า** — ธีม, ภาษา, โหมดนำทาง, ความหนาแน่น, นาฬิกา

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

---

## 📚 เอกสารทั้งหมด

| เอกสาร | คำอธิบาย |
|--------|---------|
| 📖 [คู่มือติดตั้ง](INSTALL.md) | ติดตั้งและรันโปรเจกต์อย่างละเอียด |
| 📋 [แผนการ Implement](IMPLEMENTATION_PLAN.md) | แผนงานและฟีเจอร์ทั้งหมด |
| 🗺️ [Roadmap](ROADMAP.md) | แผนการพัฒนาระยะยาว |
| 🏗️ [สถาปัตยกรรมระบบ](ARCHITECTURE.md) | โครงสร้างและข้อมูลไหลในระบบ |
| 🤖 [คู่มือทำงานกับ AI](AI_GUIDE.md) | วิธีสื่อสารและสั่งงาน AI Agent |
| 🤝 [คู่มือการมีส่วนร่วม](CONTRIBUTING.md) | วิธี contribute โค้ด |
| 📋 [คู่มือเก็บ Requirement](REQUIREMENTS_GATHERING.md) | คำถามที่ควรถามเมื่อรับงาน |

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

---

## 📂 โครงสร้างโปรเจกต์

```
mydesk/
├── electron/          # Electron main process
├── src/
│   ├── components/    # UI components
│   ├── core/          # Stores, types, utils
│   ├── pages/         # Page components
│   └── i18n/          # Translations
├── start.sh           # Quick start (Linux/macOS)
└── start.bat          # Quick start (Windows)
```

---

## 📄 ลิขสิทธิ์

© 2026 MyDesk. สงวนลิขสิทธิ์ทุกประการ.
