# 📚 คู่มือติดตั้ง MyDesk v1.0.0

> **MyDesk** — แอปพลิเคชันจัดการชีวิตส่วนตัวและครอบครัว (Desktop App)

---

## 📋 สารบัญ

1. [ความต้องการของระบบ](#-ความต้องการของระบบ)
2. [ติดตั้งจาก Release](#-ติดตั้งจาก-release-แนะนำ)
3. [ติดตั้งจาก Source Code](#-ติดตั้งจาก-source-code)
4. [ตั้งค่า OAuth (Social Login)](#-ตั้งค่า-oauth-social-login)
5. [ตั้งค่าและใช้งาน](#-ตั้งค่าและใช้งาน)
6. [ฟีเจอร์ทั้งหมด](#-ฟีเจอร์ทั้งหมด)
7. [แก้ไขปัญหาเบื้องต้น](#-แก้ไขปัญหาเบื้องต้น)
8. [ข้อมูลเพิ่มเติม](#-ข้อมูลเพิ่มเติม)

---

## 💻 ความต้องการของระบบ

### สำหรับติดตั้งจาก Release
| ระบบปฏิบัติการ | ความต้องการขั้นต่ำ |
|---------------|-------------------|
| **Windows** | Windows 10 (64-bit) ขึ้นไป |
| **macOS** | macOS 11 (Big Sur) ขึ้นไป |
| **Linux** | Ubuntu 20.04 / Fedora 34 / หรือเทียบเท่า |

### สำหรับติดตั้งจาก Source Code
| เครื่องมือ | เวอร์ชันที่แนะนำ |
|-----------|-----------------|
| **Node.js** | v18.17.0 ขึ้นไป |
| **npm** | v9.6.7 ขึ้นไป (หรือ yarn/pnpm) |
| **Git** | 任意เวอร์ชันล่าสุด |

---

## 📦 ติดตั้งจาก Release (แนะนำ)

### ขั้นตอนที่ 1: ดาวน์โหลด

ดาวน์โหลดไฟล์ตามระบบปฏิบัติการของคุณ:

| ระบบปฏิบัติการ | ลิงก์ดาวน์โหลด |
|--------------|----------------|
| **Windows** | `MyDesk-1.0.0-setup.exe` (NSIS Installer) |
| **macOS** | `MyDesk-1.0.0.dmg` |
| **Linux** | `MyDesk-1.0.0.AppImage` |

### ขั้นตอนที่ 2: ติดตั้ง

#### Windows
1. ดับเบิลคลิกไฟล์ `MyDesk-1.0.0-setup.exe`
2. ทำตามขั้นตอนในตัวติดตั้ง
3. เลือกโฟลเดอร์ติดตั้ง (แนะนำ: ใช้ค่าเริ่มต้น)
4. คลิก **ติดตั้ง** แล้วรอจนเสร็จ
5. คลิก **เสร็จสิ้น** เพื่อเปิดแอป

#### macOS
1. ดับเบิลคลิกไฟล์ `MyDesk-1.0.0.dmg`
2. ลากไอคอน **MyDesk** ไปที่โฟลเดอร์ **Applications**
3. เปิด **Finder** → **Applications** → คลิกขวาที่ **MyDesk** → **เปิด**
4. คลิก **เปิด** ในหน้าต่างยืนยันความปลอดภัย

#### Linux (AppImage)
1. ให้สิทธิ์ไฟล์:
   ```bash
   chmod +x MyDesk-1.0.0.AppImage
   ```
2. รันไฟล์:
   ```bash
   ./MyDesk-1.0.0.AppImage
   ```
3. หรือติดตั้งแบบ system-wide:
   ```bash
   sudo ./MyDesk-1.0.0.AppImage --install
   ```

---

## 🔧 ติดตั้งจาก Source Code

### ขั้นตอนที่ 1: ตรวจสอบเวอร์ชัน

```bash
node --version    # ต้อง v18.17.0 ขึ้นไป
npm --version     # ต้อง v9.6.7 ขึ้นไป
```

### ขั้นตอนที่ 2: Clone โปรเจกต์

```bash
git clone https://github.com/your-username/mydesk.git
cd mydesk
```

### ขั้นตอนที่ 3: ติดตั้ง Dependencies

```bash
npm install
```

> **หมายเหตุ:** หากมีปัญหา dependencies ให้ลอง:
> ```bash
> npm install --legacy-peer-deps
> ```

### ขั้นตอนที่ 4: คัดลอกไฟล์ Environment

```bash
cp .env.example .env.local
```

> แก้ไข `.env.local` สำหรับตั้งค่า OAuth (ดูหัวข้อถัดไป)

### ขั้นตอนที่ 5: โหมด Development

```bash
# รันในโหมด development (Vite + Electron)
npm run dev
```

แอปจะเปิดขึ้นอัตโนมัติที่ `http://localhost:5173`

### ขั้นตอนที่ 6: Build สำหรับ Production

```bash
# Build ไฟล์สำหรับติดตั้ง
npm run build

# ไฟล์ที่ได้จะอยู่ในโฟลเดอร์ release/
ls release/
```

---

## 🔑 ตั้งค่า OAuth (Social Login)

### ขั้นตอนที่ 1: สมัคร OAuth กับแต่ละ Provider

#### Google OAuth 2.0
1. ไปที่ [Google Cloud Console](https://console.cloud.google.com/)
2. สร้าง Project ใหม่
3. เปิดใช้งาน **Google+ API** หรือ **People API**
4. ไปที่ **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. ตั้งค่า **Application type** = `Desktop app`
6. คัดลอก **Client ID** ใส่ใน `.env.local`

#### Facebook Login
1. ไปที่ [Facebook Developers](https://developers.facebook.com/)
2. สร้าง App ใหม่ → เลือก **Consumer**
3. ไปที่ **Facebook Login** → **Settings**
4. เพิ่ม **Valid OAuth Redirect URIs** = `http://localhost:18523/callback`
5. คัดลอก **App ID** ใส่ใน `.env.local`

#### LINE Login
1. ไปที่ [LINE Developers Console](https://developers.line.biz/console/)
2. สร้าง Provider ใหม่ → สร้าง Channel → เลือก **LINE Login**
3. ตั้งค่า **Callback URL** = `http://localhost:18523/callback`
4. คัดลอก **Channel ID** ใส่ใน `.env.local`

#### TikTok Login
1. ไปที่ [TikTok Developers](https://developers.tiktok.com/)
2. สร้าง App ใหม่
3. ตั้งค่า **Redirect URI** = `http://localhost:18523/callback`
4. คัดลอก **Client Key** ใส่ใน `.env.local`

### ขั้นตอนที่ 2: แก้ไข .env.local

```bash
# แก้ไขไฟล์ .env.local
GOOGLE_CLIENT_ID=123456789-abc123.apps.googleusercontent.com
FACEBOOK_CLIENT_ID=123456789012345
LINE_CHANNEL_ID=1234567890
TIKTOK_CLIENT_KEY=awxxxxxxxxxxxxxxxxxxxxxxx
```

### ขั้นตอนที่ 3: รันใหม่

```bash
npm run dev
```

---

## 🎛️ ตั้งค่าและใช้งาน

### หน้าจอเข้าสู่ระบบ

เมื่อเปิดแอปครั้งแรก จะเห็นหน้าเข้าสู่ระบบ:

| ปุ่ม | ฟังก์ชัน |
|-----|---------|
| 🔴 **เข้าสู่ระบบด้วย Google** | ใช้ Google Account |
| 🟢 **เข้าสู่ระบบด้วย LINE** | ใช้ LINE Account |
| 🔵 **เข้าสู่ระบบด้วย Facebook** | ใช้ Facebook Account |
| ⚫ **เข้าสู่ระบบด้วย TikTok** | ใช้ TikTok Account |
| ⚪ **ใช้งานแบบออฟไลน์** | ไม่ต้อง login (ข้อมูลเก็บในเครื่อง) |

> **แนะนำ:** สำหรับการเริ่มต้น ให้เลือก **ใช้งานแบบออฟไลน์** ก่อน

### โหมดนำทาง

เข้าที่ **ตั้งค่า** → **โหมดนำทาง**

| โหมด | ลักษณะ |
|-----|--------|
| **แถบข้าง (Sidebar)** | เมนูอยู่ด้านซ้ายหรือขวา |
| **ท็อคด้านล่าง (Dock)** | เมนู compact อยู่ด้านล่างขวา |

### ตั้งค่าอื่นๆ

| การตั้งค่า | ตัวเลือก |
|-----------|---------|
| **ธีม** | มืด / สว่าง |
| **ภาษา** | 🇹🇭 ไทย / 🇬🇧 English |
| **ความหนาแน่น** | กระชับ / ปกติ / สะดวกสบาย |
| **วันเริ่มต้นสัปดาห์** | วันจันทร์ / วันอาทิตย์ |
| **นาฬิกา** | แสดง/ซ่อน + 24 ชม./12 ชม. |

---

## 🌟 ฟีเจอร์ทั้งหมด

### 📅 ปฏิทิน
- ✅ ดูแบบเดือน/สัปดาห์/วัน
- ✅ คลิกวันเพื่อสร้าง/แก้ไขอีเว้นต์
- ✅ ลากคลุมหลายวันเพื่อสร้างอีเว้นต์ช่วง
- ✅ **Ctrl+Click** เลือก/ยกเลิกรายวัน
- ✅ **Shift+Click** เลือกช่วงวันที่
- ✅ Drag-to-select เลือกช่วงด้วยการลาก
- ✅ ตั้งค่าวันเริ่มต้นสัปดาห์ (จ./อา.)

### 📝 รายการ (Records)
- ✅ สร้างรายการ Multi-function (เหตุการณ์/งาน/การเงิน/บันทึก/แจ้งเตือน/เป้าหมาย)
- ✅ แก้ไขและลบรายการ
- ✅ Multi-select + Bulk delete

### 💰 การเงิน
- ✅ สมุดบัญชี (กระเป๋ารายวัน/กองทุนออม/เงินกู้/บัตรเครดิต)
- ✅ คำนวณดอกเบี้ย (ธรรมดา/ทบต้น/บัตรเครดิต/สินเชื่อ)
- ✅ ติดตามเป้าหมายออมเงิน

### 🔔 แจ้งเตือน
- ✅ ตั้งเวลาแจ้งเตือน
- ✅ กำหนดการซ้ำ (รายวัน/รายสัปดาห์/รายเดือน/รายปี)

### 👤 ผู้ใช้
- ✅ Social Login (Google/LINE/Facebook/TikTok)
- ✅ โหมดออฟไลน์ (ไม่ต้อง login)
- ✅ ข้อมูลผู้ใช้ใน Settings

### ⚙️ การตั้งค่า
- ✅ โหมดนำทาง (Sidebar/Dock)
- ✅ ความหนาแน่นแสดงผล (กระชับ/ปกติ/สะดวกสบาย)
- ✅ นาฬิกา (แสดง/ซ่อน + 24h/12h)
- ✅ วันเริ่มต้นสัปดาห์ (จ./อา.)

---

## 🛠️ แก้ไขปัญหาเบื้องต้น

### ปัญหา: `npm install` ล้มเหลว

```bash
# วิธีที่ 1: ลบ node_modules แล้วติดตั้งใหม่
rm -rf node_modules package-lock.json
npm install

# วิธีที่ 2: ใช้ legacy-peer-deps
npm install --legacy-peer-deps

# วิธีที่ 3: ใช้ yarn แทน
npm install -g yarn
yarn install
```

### ปัญหา: `npm run dev` ไม่ทำงาน

```bash
# ตรวจสอบ port ที่ถูกใช้งาน
lsof -i :5173

# เปลี่ยน port ใน .env.local
VITE_PORT=5174

# รันใหม่
npm run dev
```

### ปัญหา: Electron ไม่เปิด

```bash
# ตรวจสอบ Electron
npx electron --version

# รีอินสตอล Electron
rm -rf node_modules/electron
npm install electron
```

### ปัญหา: Build ไม่ผ่าน

```bash
# ตรวจสอบ TypeScript
npx tsc --noEmit

# แก้ไข error ที่พบ แล้ว build ใหม่
npm run build
```

### ปัญหา: ข้อมูลหายหลังปิดแอป

- ข้อมูลเก็บใน SQLite database ที่: `<userData>/mydesk.db`
  - **Windows:** `%APPDATA%/MyDesk/mydesk.db`
  - **macOS:** `~/Library/Application Support/MyDesk/mydesk.db`
  - **Linux:** `~/.config/MyDesk/mydesk.db`

ระบบจะสร้างสำเนาฐานข้อมูลอัตโนมัติเมื่อเปิดแอป (อย่างน้อยวันละครั้ง) และเก็บไว้ 14 ชุดล่าสุดที่ `<userData>/backups/`.

### ส่งออกและนำเข้าข้อมูล

ไปที่ **ตั้งค่า → ข้อมูลและการสำรอง** แล้วเลือก:

- **ส่งออกทั้งหมด (JSON):** ส่งออกข้อมูลจากทุกตารางในฐานข้อมูล เพื่อสำรองหรือย้ายเครื่อง
- **ส่งออกรายการ (CSV):** ส่งออกรายการบันทึกเพื่อนำไปเปิดในโปรแกรมสเปรดชีต
- **นำเข้าข้อมูล:** JSON จะเขียนทับข้อมูลฐานข้อมูลชุดปัจจุบัน ส่วน CSV จะเพิ่มหรืออัปเดตรายการตาม `id`

ก่อนนำเข้าทุกครั้ง แอปจะสร้าง SQLite backup อัตโนมัติ

### การแจ้งเตือน

เมื่อเปิดโมดูล **แจ้งเตือน** ในแบบฟอร์มรายการ MyDesk จะตรวจเวลานัดทุก 30 วินาทีขณะที่แอปทำงาน และส่ง Desktop notification ภายใน 5 นาทีหลังเวลาที่กำหนด รองรับรายการที่ทำซ้ำรายวัน รายสัปดาห์ รายเดือน และรายปี โดยแจ้งเพียงครั้งเดียวต่อรอบ

---

## 📂 โครงสร้างโปรเจกต์

```
mydesk/
├── electron/              # Electron main process
│   ├── main.ts           # Main entry point + IPC handlers
│   └── preload.ts        # Bridge between main/renderer
├── src/
│   ├── components/
│   │   ├── calendar/      # ปฏิทิน (MonthView, WeekView, DayView)
│   │   ├── common/        # Component ทั่วไป (Button, Modal, FilterPanel)
│   │   ├── finance/       # การเงิน (AccountBook, InterestCalculator)
│   │   ├── layout/        # Layout (AppShell, Sidebar, BottomDock)
│   │   └── records/       # รายการ (RecordForm, RecordCard, RecordList)
│   ├── core/
│   │   ├── store/         # Zustand stores (uiStore, recordStore, authStore)
│   │   ├── types/         # TypeScript types
│   │   └── utils/         # Utility functions (date, finance, i18n)
│   ├── i18n/              # แปลภาษา (Thai + English)
│   ├── pages/             # หน้าจอ (Home, Calendar, Projects, Finance, Notes, Settings)
│   └── App.tsx            # Root component
├── tailwind.config.js
├── vite.config.ts
└── package.json
```

---

## 📞 ติดต่อ

| ช่องทาง | ข้อมูล |
|--------|-------|
| **GitHub Issues** | github.com/your-username/mydesk/issues |
| **Email** | support@mydesk.app |

---

## 📜 ลิขสิทธิ์

© 2026 MyDesk. สงวนลิขสิทธิ์ทุกประการ.
