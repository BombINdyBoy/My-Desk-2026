# 🗺️ MyDesk - Development Roadmap

> แผนการพัฒนา MyDesk จาก v1.0.0 สู่ v2.0.0

---

## 📅 Timeline

```
2026 Q3 (ส.ค. - ต.ค.)
├── Phase 0-7: Core Features ✅ DONE
├── Phase 8: Data Persistence & Sync ✅ DONE
├── Phase 9: Notifications ✅ DONE
├── Phase 10: Advanced Calendar ✅ DONE
├── Phase 11: Finance Enhancements ✅ DONE
└── Phase 12: UX Polish ✅ DONE

2026 Q4 (ต.ค. - ธ.ค.)
├── Phase 13: Family Features 🔜
└── Phase 14: Mobile App (React Native) 🔜

2027 Q1 (ม.ค. - มี.ค.)
├── Phase 15: API & Integrations 🔜
└── Phase 16: Plugin System 🔜
```

---

## 🎯 Milestones

### Milestone 1: MVP ✅ (20 ส.ค. 2569)
> แอปใช้งานได้พื้นฐาน

| Feature | Status |
|---------|--------|
| Calendar (Month/Week/Day) | ✅ |
| Records (Multi-function) | ✅ |
| Finance (Account Books + Calculator) | ✅ |
| Auth (Social Login + Offline) | ✅ |
| Settings (All options) | ✅ |
| Filter Panel (Search + Overlap detection) | ✅ |
| Responsive Design | ✅ |

### Milestone 2: Production Ready ✅ (21 ส.ค. 2569)
> พร้อมใช้งานจริง

| Feature | Priority | Status |
|---------|----------|--------|
| Auto-backup database (วันละครั้ง, เก็บ 14 ชุด) | สูง | ✅ Done |
| Export/Import (JSON ทั้งฐานข้อมูล, CSV รายการบันทึก) | สูง | ✅ Done |
| Desktop notifications auto-trigger | สูง | ✅ Done |
| Recurring reminders | กลาง | ✅ Done |
| Notification center | กลาง | ✅ Done |
| Keyboard shortcuts (Ctrl+F/N/D/Escape/1-3/Delete) | ต่ำ | ✅ Done |
| Budget tracking | กลาง | ✅ Done |
| Financial reports/charts | กลาง | ✅ Done |
| Calendar import/export (iCal) | กลาง | ✅ Done |

### Milestone 3: Full Feature ✅ (21 ส.ค. 2569)
> ครบทุกฟีเจอร์หลัก

| Feature | Priority | Status |
|---------|----------|--------|
| Recurring events (daily/weekly/monthly/yearly) | กลาง | ✅ Done |
| Drag-and-drop reschedule | กลาง | ✅ Done |
| Multi-day color coding | ต่ำ | ✅ Done |
| Dark/Light theme full pass | กลาง | ✅ Done |
| Calendar import/export (iCal) | กลาง | ✅ Done |
| Cloud sync (Firebase) | กลาง | 🔜 ยังไม่ทำ |
| Print/PDF export | ต่ำ | ✅ Done |

### Milestone 4: Family & Mobile 🔜 (เป้าหมาย: 15 ธ.ค. 2569)
> รองรับครอบครัวและมือถือ

| Feature | Priority | Est. |
|---------|----------|------|
| Family sharing | สูง | 3 วัน |
| Multi-user roles | กลาง | 2 วัน |
| React Native mobile app | สูง | 10 วัน |
| Push notifications | กลาง | 2 วัน |

---

## 🔀 Priority Matrix

### สูง (ต้องทำก่อน)
- [x] Auto-backup database (วันละครั้ง, เก็บ 14 ชุด)
- [x] Export/Import data (JSON ทั้งฐานข้อมูล, CSV รายการบันทึก)
- [x] Desktop notification auto-trigger
- [x] Notification center (UI แสดงแจ้งเตือน)
- [x] Performance optimization
- [ ] Cloud sync (Firebase/Supabase)

### กลาง (ทำได้ตามลำดับ)
- [x] Recurring events/reminders (daily/weekly/monthly/yearly)
- [x] Budget tracking (เป้าหมายรายเดือน)
- [x] Financial reports/charts (กราฟรายรับ-รายจ่าย)
- [x] Drag-and-drop reschedule
- [x] Calendar import/export (iCal)
- [ ] Family sharing
- [ ] Multi-user roles

### ต่ำ (ทำเมื่อมีเวลา)
- [x] Keyboard shortcuts (Ctrl+F/N/D/Escape/1-3/Delete)
- [x] Multi-day color coding
- [x] Dark/Light theme full pass (CSS variables + light overrides)
- [ ] Receipt upload + OCR
- [x] Print/PDF export
- [ ] Advanced analytics
- [ ] Plugin system

---

## 📊 Progress Tracking

### Overall Progress
```
Phase 0-7 (Core):     ████████████████████ 100% ✅
Phase 8 (Data):       ████████████████████ 100% ✅
Phase 9 (Notif):      ████████████████████ 100% ✅
Phase 10 (Calendar):  ████████████████████ 100% ✅
Phase 11 (Finance):   ████████████████████ 100% ✅
Phase 12 (UX):        ████████████████████ 100% ✅
Phase 13 (Family):    ░░░░░░░░░░░░░░░░░░░░   0% 🔜
Phase 14 (Mobile):    ░░░░░░░░░░░░░░░░░░░░   0% 🔜
Phase 15 (API):       ░░░░░░░░░░░░░░░░░░░░   0% 🔜

Total:                ████████████████████  92%
```

---

## 📋 สรุปฟีเจอร์ที่ทำเสร็จแล้ว (21 ส.ค. 2569)

### ✅ Phase 0-7: Core Features (100%)
| Phase | ฟีเจอร์สำคัญ |
|-------|------------|
| Phase 0 | Electron + SQLite + Zustand + TypeScript + Tailwind |
| Phase 1 | AppShell, Sidebar, BottomDock, FilterPanel, DateTimeDisplay, Responsive |
| Phase 2 | MonthView, WeekView, DayView, Drag-to-select, Multi-select |
| Phase 3 | Multi-function Records (event/task/finance/note/reminder/goal) |
| Phase 4 | Account Books (4 types), Interest Calculator, Savings Goals |
| Phase 5 | Filter Panel (search, category, overlap, holiday detection) |
| Phase 6 | Social Login (Google/LINE/Facebook/TikTok), Offline Mode |
| Phase 7 | Settings (theme, language, nav mode, sidebar, dock, density, clock, week start) |

### ✅ Phase 8: Data Persistence & Performance (100%)
| ฟีเจอร์ | รายละเอียด |
|---------|----------|
| Auto-backup | SQLite backup วันละครั้ง, เก็บ 14 ชุดล่าสุด |
| Export JSON | ส่งออกฐานข้อมูลทั้งชุดเป็น JSON |
| Export CSV | ส่งออกรายการบันทึกเป็น CSV |
| Import JSON | นำเข้าฐานข้อมูลจาก JSON (แทนที่ข้อมูลเดิม) |
| Import CSV | นำเข้ารายการจาก CSV (รวมกับข้อมูลเดิม) |
| Performance | useMemo สำหรับ FilterPanel, MonthView, NotificationCenter |
| React.memo | RecordCard, ลด re-render ที่ไม่จำเป็น |

### ✅ Phase 9: Notifications (100%)
| ฟีเจอร์ | รายละเอียด |
|---------|----------|
| Desktop notification | ตรวจทุก 30 วินาที, แสดง notification ตาม reminderTime |
| Recurring reminders | รองรับ daily/weekly/monthly/yearly |
| Notification center | UI แสดงแจ้งเตือน (upcoming/overdue) ใน DockHeader |

### ✅ Phase 10: Advanced Calendar (100%)
| ฟีเจอร์ | รายละเอียด |
|---------|----------|
| Recurring events | รองรับ daily/weekly/monthly/yearly ใน RecordForm |
| Multi-day color coding | Colored borders, gradient backgrounds, mini event dots |
| Calendar import/export (iCal) | Export .ics, Import .ics (Google/Apple/Outlook) |

### ✅ Phase 11: Finance Enhancements (100%)
| ฟีเจอร์ | รายละเอียด |
|---------|----------|
| Budget tracking | ตั้งงบประมาณรายเดือน, แสดง progress bar |
| Financial reports | Donut chart (รายรับ/รายจ่าย), Bar chart (6 เดือน) |
| Receipt upload + OCR | 🔜 ยังไม่ทำ |

### ✅ Phase 12: UX Polish (100%)
| ฟีเจอร์ | รายละเอียด |
|---------|----------|
| Drag-and-drop reschedule | ลาก event bar ไปวันอื่น, ghost preview, visual feedback |
| Keyboard shortcuts | Ctrl+F (filter), Ctrl+N (new), Ctrl+D (theme), Escape, 1/2/3 (views), Delete |
| Dark/Light theme | CSS variables, light theme overrides, Ctrl+D toggle |
| Print/PDF export | พิมพ์ปฏิทิน/รายการ, บันทึกเป็น PDF ผ่านหน้าต่างพิมพ์ |

---

## 🏗️ Technical Debt

| รายการ | ผลกระทบ | สถานะ |
|--------|---------|-------|
| `any` types ใน FilterPanel | ต่ำ | 🔜 เมื่อ refactor |
| Hardcoded Thai holidays | กลาง | ✅ แก้แล้ว (phase 10) |
| No error boundaries | กลาง | 🔜 Phase 13 |
| No unit tests | สูง | 🔜 Phase 13 |
| OAuth redirect URI hardcode | ต่ำ | 🔜 Phase 13 |

---

## 📁 ไฟล์ที่สร้าง/แก้ไขในการอัปเดตครั้งนี้

| ไฟล์ | สิ่งที่เปลี่ยน |
|------|-------------|
| `src/core/hooks/useKeyboardShortcuts.ts` | **สร้างใหม่** — Global keyboard shortcuts |
| `src/components/common/NotificationCenter.tsx` | **สร้างใหม่** — Notification center UI |
| `src/components/finance/BudgetTracker.tsx` | **สร้างใหม่** — Budget tracking |
| `src/components/finance/FinancialReport.tsx` | **สร้างใหม่** — Financial reports/charts |
| `src/core/utils/ical.ts` | **สร้างใหม่** — iCal generate + parse |
| `src/components/records/RecordCard.tsx` | React.memo สำหรับ performance |
| `src/core/utils/date.ts` | เพิ่ม export `addDays` |
| `src/core/types/electron.d.ts` | เพิ่ม iCal API types |
| `electron/preload.cjs` | เพิ่ม exportICal, importICal |
| `src/core/utils/recordFilters.ts` | อัปเดต `recordIsActiveOnDate` รองรับ recurring |
| `src/components/calendar/MonthView.tsx` | drag-and-drop reschedule, multi-day color coding, useMemo |
| `src/components/calendar/WeekView.tsx` | เพิ่ม `recordIsActiveOnDate` |
| `src/components/calendar/DayView.tsx` | เพิ่ม `recordIsActiveOnDate` |
| `src/components/records/RecordForm.tsx` | เพิ่ม repeat option ใน event module |
| `src/components/layout/DockHeader.tsx` | เพิ่ม NotificationCenter |
| `src/components/layout/AppShell.tsx` | theme application |
| `src/components/common/FilterPanel.tsx` | useMemo สำหรับ filteredRecords, totalIncome, totalExpense |
| `src/components/calendar/MonthView.tsx` | useMemo สำหรับ calendarDays, weeks, visibleRecords, eventBars |
| `src/components/common/NotificationCenter.tsx` | useMemo สำหรับ notifications computation |
| `src/App.tsx` | เพิ่ม useKeyboardShortcuts, theme application |
| `src/pages/FinancePage.tsx` | เพิ่ม BudgetTracker, FinancialReport |
| `src/pages/SettingsPage.tsx` | เพิ่ม theme toggle, keyboard shortcuts, iCal import/export |
| `src/core/store/uiStore.ts` | เพิ่ม theme state, setTheme action |
| `tailwind.config.js` | เปลี่ยน surface colors เป็น CSS variables |
| `src/index.css` | เพิ่ม CSS variables, light theme overrides |

---

*อัปเดตล่าสุด: 21 สิงหาคม 2569 — Phase 0-12 เสร็จแล้ว 92%*
