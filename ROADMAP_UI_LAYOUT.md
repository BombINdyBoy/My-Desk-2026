# 🗺️ โรดแมพ - UI Layout Optimization

> เป้าหมาย: **เพิ่มพื้นที่แสดงผลข้อมูลหลัก** แต่ยังใช้ Filter ได้ง่ายและสะดวก

---

## 📊 สถานะปัจจุบัน

| Component | ตำแหน่ง | ความกว้าง |
|-----------|---------|----------|
| Sidebar | ซ้าย | 60-240px (auto-hide) |
| Main Content | กลาง | flex-1 |
| FilterPanel | ขวา | ~280px (fixed) |
| DateTimeDisplay | บนกลาง | ~200px |

**ปัญหา:** FilterPanel ใช้พื้นที่ขวา ~280px ตลอดเวลา ทำให้พื้นที่ content ลดลง

---

## 🎯 แนวทางแก้ไข (4 ตัวเลือก)

### ตัวเลือก 1: Collapsible Filter Panel
> Filter ย่อ/ขยายด้วยปุ่ม hoặc hover

```
┌─────────────────────────────────────────────┐
│              DateTime Display               │
├──────┬──────────────────────┬───────────────┤
│      │                      │  [◀] Filter   │
│ Side │    Main Content      │  ┌─────────┐  │
│ bar  │    (กว้างขึ้น)        │  │ Search  │  │
│      │                      │  │ Category│  │
│      │                      │  │ Stats   │  │
│      │                      │  └─────────┘  │
├──────┴──────────────────────┴───────────────┤
│                   Bottom Dock               │
└─────────────────────────────────────────────┘
```

**ข้อดี:**
- ✅ ผู้ใช้ควบคุมได้ว่าต้องการเห็น Filter หรือไม่
- ✅ พื้นที่ content ขยายได้สูงสุดเมื่อซ่อน Filter

**ข้อเสีย:**
- ❌ ต้องคลิกเพื่อเปิด Filter ทุกครั้ง
- ❌ ไม่เห็นข้อมูล filter ตลอดเวลา

---

### ตัวเลือก 2: Overlay Filter Panel
> Filter เลื่อนทับ content เมื่อเปิด

```
┌─────────────────────────────────────────────┐
│              DateTime Display               │
├──────┬──────────────────────────────────────┤
│      │                      ┌──────────────┐│
│ Side │    Main Content      │   Filter     ││
│ bar  │    (กว้างสุด)         │   (Overlay)  ││
│      │                      │              ││
│      │                      │              ││
├──────┴──────────────────────┴──────────────┤
│                   Bottom Dock               │
└─────────────────────────────────────────────┘
```

**ข้อดี:**
- ✅ Main content ใช้พื้นที่เต็มจอ
- ✅ Filter แสดงเมื่อต้องการเท่านั้น

**ข้อเสีย:**
- ❌ Filter บัง content เมื่อเปิด
- ❌ ไม่เห็น content ขณะ filter

---

### ตัวเลือก 3: Top Filter Bar
> Filter ย้ายไปอยู่ด้านบน (แนวนอน)

```
┌─────────────────────────────────────────────┐
│              DateTime Display               │
├──────┬──────────────────────────────────────┤
│      │ [Search...] [Category ▼] [Date ▼]   │
│ Side ├──────────────────────────────────────┤
│ bar  │                                      │
│      │         Main Content                 │
│      │         (กว้างสุด)                    │
│      │                                      │
├──────┴──────────────────────────────────────┤
│                   Bottom Dock               │
└─────────────────────────────────────────────┘
```

**ข้อดี:**
- ✅ Main content กว้างสุด (ไม่มี panel ด้านขวา)
- ✅ Filter เข้าถึงง่าย (อยู่ด้านบน)

**ข้อเสีย:**
- ❌ พื้นที่ filter จำกัด (แนวนอน)
- ❌ ต้อง redesign filter UI ทั้งหมด

---

### ตัวเลือก 4: Responsive Filter Panel
> Filter ปรับขนาดตามหน้าจอ

```
 Desktop (>1200px)          Tablet (768-1200px)       Mobile (<768px)
┌──────┬────────┬────┐    ┌──────┬─────────┐      ┌──────────┐
│      │Content │Filt│    │      │ Content │      │ Content  │
│ Side │        │er  │    │ Side │         │      │          │
│ bar  │        │    │    │ bar  │         │      │          │
├──────┴────────┴────┤    ├──────┴─────────┤      ├──────────┤
│     Bottom Dock    │    │   Bottom Dock  │      │   Dock   │
└────────────────────┘    └────────────────┘      └──────────┘
  Filter: 280px              Filter: 0px            Filter: Overlay
```

**ข้อดี:**
- ✅ ปรับตามขนาดจออัตโนมัติ
- ✅ ประสบการณ์ดีทุกอุปกรณ์

**ข้อเสีย:**
- ❌ ซับซ้อนในการ implement
- ❌ ต้อง test หลายขนาดจอ

---

## 🚀 โรดแมพการ Implement

### Phase 1: Filter Panel Modes (1-2 วัน)
- [ ] เพิ่ม `filterMode` ใน Settings ('side' | 'overlay' | 'top' | 'hidden')
- [ ] สร้าง FilterOverlay component
- [ ] สร้าง FilterTopBar component
- [ ] อัปเดต AppShell รองรับทุก mode

### Phase 2: Collapsible Behavior (1 วัน)
- [ ] เพิ่มปุ่ม collapse/expand ที่ขอบ FilterPanel
- [ ] Animation เมื่อ slide เปิด/ปิด
- [ ] Remember state ใน localStorage

### Phase 3: Responsive Design (1-2 วัน)
- [ ] ตรวจสอบ viewport width
- [ ] เปลี่ยน filterMode อัตโนมัติตามขนาดจอ
- [ ] Touch gesture สำหรับ slide filter

### Phase 4: UX Enhancement (1 วัน)
- [ ] Keyboard shortcut สำหรับ toggle filter (Ctrl+F)
- [ ] Quick filter chips แทน panel ขนาดใหญ่
- [ ] Filter presets (บันทึกการตั้งค่าที่ใช้บ่อย)

---

## 📐 ขนาดหน้าจอที่แนะนำ

| อุปกรณ์ | ความกว้าง | Filter Mode แนะนำ |
|---------|----------|-------------------|
| Desktop HD | >1400px | Side Panel (280px) |
| Desktop | 1024-1400px | Side Panel (240px) หรือ Overlay |
| Tablet | 768-1024px | Overlay |
| Mobile | <768px | Overlay + Bottom Sheet |

---

## 🎨 UI Components ที่ต้องแก้ไข

### ไฟล์ที่ต้องแก้:
1. `src/core/types/record.ts` - เพิ่ม FilterMode type
2. `src/core/store/uiStore.ts` - เพิ่ม filterMode state
3. `src/components/common/FilterPanel.tsx` - รองรับทุก mode
4. `src/components/common/FilterOverlay.tsx` - สร้างใหม่
5. `src/components/common/FilterTopBar.tsx` - สร้างใหม่
6. `src/components/layout/AppShell.tsx` - จัดการ layout ตาม mode
7. `src/pages/SettingsPage.tsx` - เพิ่มตั้งค่า filter mode

---

## 📊 ผลกระทบต่อพื้นที่

| Mode | Main Content Width | Filter Access |
|------|-------------------|---------------|
| Side (current) | ~60% | สะดวก (อยู่ด้านขวา) |
| Side (compact) | ~70% | สะดวก (ย่อเล็ก) |
| Overlay | ~95% | ต้องคลิกเปิด |
| Top Bar | ~95% | สะดวก (ด้านบน) |
| Hidden | ~100% | ต้องเปิดจากเมนู |

---

## 💡 คำแนะนำ

**สำหรับ Desktop App แนะนำ:**
1. **ตัวเลือก 1 (Collapsible)** สำหรับผู้ใช้ที่ต้องการ filter บ่อย
2. **ตัวเลือก 3 (Top Bar)** สำหรับ maximize พื้นที่ content

**สำหรับ Responsive แนะนำ:**
1. **ตัวเลือก 4 (Responsive)** ที่ปรับตามขนาดจออัตโนมัติ

---

## ❓ คำถามสำหรับตัดสินใจ

1. ผู้ใช้ filter บ่อยแค่ไหน? (ทุกวัน / บางครั้ง / แทบไม่ใช้)
2. ต้องการเห็น filter ตลอดเวลาหรือไม่?
3. ต้องการรองรับ Tablet/Mobile ด้วยหรือไม่?
4. มีรูปตัวอย่าง (1-4) ที่ชอบมากที่สุดหรือไม่?

---

*อัปเดตล่าสุด: 20 สิงหาคม 2569*
