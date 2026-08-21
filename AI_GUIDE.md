# 🤖 AI_GUIDE.md - คู่มือการทำงานร่วมกับ AI

> วิธีสื่อสารและสั่งงาน AI Agent ให้ได้ผลลัพธ์ที่ดีที่สุดสำหรับโปรเจกต์ MyDesk

---

## 🎯 หลักการสื่อสารกับ AI

### 1. ระบุขอบเขตให้ชัดเจน

```
❌ ไม่ดี: "ช่วยแก้ไขหน้า Settings"
✅ ดี: "ช่วยเพิ่มตัวเลือก 'วันเริ่มต้นสัปดาห์' (จ./อา.) ในหน้า Settings"
```

### 2. ระบุไฟล์ที่เกี่ยวข้อง

```
❌ ไม่ดี: "แก้ไข filter"
✅ ดี: "แก้ไข src/components/common/FilterPanel.tsx ให้แสดงรายการที่สร้างทั้งหมด"
```

### 3. ระบุพฤติกรรมที่ต้องการ

```
❌ ไม่ดี: "ทำให้ filter ดีขึ้น"
✅ ดี: "เมื่อคลิกที่รายการใน filter panel ให้เปิดฟอร์มแก้ไขอีเว้นต์นั้น"
```

### 4. ระบุ Constraints

```
❌ ไม่ดี: "เพิ่ม login"
✅ ดี: "เพิ่ม social login (Google/LINE/Facebook/TikTok) พร้อม offline mode"
```

---

## 📝 ตัวอย่าง Prompt ที่ดี

### สร้างฟีเจอร์ใหม่
```
เพิ่มฟีเจอร์ "Drag-and-drop reschedule" ใน MonthView
- ลาก event bar ไปวันอื่นเพื่อเปลี่ยนวันที่
- ต้อง update startDate/endDate ใน database
- แสดง toast notification เมื่อแก้ไขสำเร็จ
- ไฟล์ที่ต้องแก้: MonthView.tsx, recordStore.ts
```

### แก้ไข UI
```
แก้ไข FilterPanel.tsx ให้แสดง "วันหยุดนักขัตฤกษ์" ที่ใกล้มาถึง
- แสดง 5 วันหยุดถัดไป
- แสดงวันที่เหลือ (countdown)
- คลิกเพื่อดูรายละเอียด
```

### แก้ไข Bug
```
แก้ไข bug: ปฏิทินแสดงวันผิดเมื่อเปลี่ยนเดือน
- MonthView.tsx แสดงวันที่ 32 ในบางเดือน
- น่าจะเป็นปัญหาที่ getCalendarDays() ใน date.ts
- ต้อง test กับทุกเดือน
```

### Refactor
```
Refactor โค้ดใน FilterPanel.tsx
- แยก overlay mode เป็น component ใหม่
- ใช้ useCallback สำหรับ event handlers
- ลบ duplicate code
```

---

## 🔧 โครงสร้างโปรเจกต์ (Quick Reference)

```
mydesk/
├── electron/           # Electron main process
│   ├── main.ts         # IPC handlers, DB, OAuth
│   └── preload.ts      # API bridge
├── src/
│   ├── components/     # UI components
│   │   ├── calendar/   # MonthView, WeekView, DayView
│   │   ├── common/     # Button, Modal, FilterPanel, DateTimeDisplay
│   │   ├── finance/    # AccountBookCard, InterestCalculator
│   │   ├── layout/     # AppShell, Sidebar, BottomDock
│   │   └── records/    # RecordForm, RecordCard, RecordList
│   ├── core/
│   │   ├── store/      # Zustand stores
│   │   ├── types/      # TypeScript types
│   │   └── utils/      # Utility functions
│   ├── pages/          # Page components
│   └── i18n/           # Translations
├── tailwind.config.js
├── vite.config.ts
└── package.json
```

---

## 🎨 Design Patterns ที่ใช้ในโปรเจกต์

### State Management (Zustand)
```typescript
// สร้าง store
export const useUIStore = create<UIState>((set, get) => ({
  // state
  isFilterOpen: true,
  
  // actions
  toggleFilter: () => set((state) => ({ isFilterOpen: !state.isFilterOpen })),
  
  // async actions
  saveSettings: async () => {
    const state = get()
    await window.electronAPI.settings.set('key', state.value)
  }
}))

// ใช้ใน component
const { isFilterOpen, toggleFilter } = useUIStore()
```

### Component Pattern
```typescript
// Props interface
interface FilterPanelProps {
  mode: 'side' | 'overlay'
}

// Component
export function FilterPanel({ mode }: FilterPanelProps) {
  const { records } = useRecordStore()
  
  // Hooks ต้องอยู่บนสุด ห้ามมี early return ก่อน hooks
  
  return (
    <div className="...">
      {/* content */}
    </div>
  )
}
```

### IPC Pattern
```typescript
// Main process (electron/main.ts)
ipcMain.handle('records:getAll', () => {
  return db.prepare('SELECT * FROM records').all()
})

// Preload (electron/preload.ts)
contextBridge.exposeInMainWorld('electronAPI', {
  records: {
    getAll: () => ipcRenderer.invoke('records:getAll')
  }
})

// Renderer (component)
const records = await window.electronAPI.records.getAll()
```

---

## 📋 Checklist ก่อนส่งงาน

- [ ] TypeScript ผ่าน: `npx tsc --noEmit`
- [ ] ไม่มี console.error ใน Preview
- [ ] UI แสดงถูกต้องในทุกขนาดจอ
- [ ] ข้อมูล persist ถูกต้อง
- [ ] ไม่มี memory leak (cleanup useEffect)
- [ ] ใช้ hooks ถูกต้อง (ไม่ early return ก่อน hooks)

---

## 🚫 สิ่งที่ไม่ควรทำ

```
❌ อย่า early return ก่อน hooks (React hooks rules)
❌ อย่าใช้ any type โดยไม่จำเป็น
❌ อย่า hardcode ค่าที่ควรเป็น config
❌ อย่า import component ที่ไม่ได้ใช้
❌ อย่าลืม cleanup useEffect
❌ อย่าใช้ window.location.reload() แทน state update
```

---

## 💡 Tips สำหรับการทำงานกับ AI

### 1. ให้ Context เกี่ยวกับ State ปัจจุบัน
```
"ตอนนี้ FilterPanel มี mode 'side' ที่แสดงด้านขวา 
ต้องการเพิ่ม mode 'overlay' ที่เลื่อนทับ content"
```

### 2. ระบุ Expected Output
```
"ต้องการให้ TypeScript ผ่าน typecheck 
และ Preview แสดงผลถูกต้อง"
```

### 3. แบ่งงานเป็น Step
```
Step 1: เพิ่ม FilterMode type
Step 2: อัปเดต uiStore
Step 3: แก้ไข FilterPanel
Step 4: ทดสอบ
```

### 4. ระบุไฟล์ที่ไม่ต้องแก้
```
"แก้ไขเฉพาะ FilterPanel.tsx 
ไม่ต้องแก้ไข recordStore.ts หรือ types"
```

---

*อัปเดตล่าสุด: 20 สิงหาคม 2569*
