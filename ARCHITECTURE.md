# 🏗️ MyDesk - System Architecture

> สถาปัตยกรรมระบบ MyDesk

---

## 🔄 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Electron Main Process                    │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │  SQLite DB   │  │  IPC Handler │  │  OAuth Providers  │  │
│  │  (records,   │◄─┤  (IPC Main)  │  │  (Google/LINE/    │  │
│  │  settings)   │  │              │  │   FB/TikTok)      │  │
│  └─────────────┘  └──────┬───────┘  └───────────────────┘  │
└───────────────────────────┼─────────────────────────────────┘
                            │ IPC
┌───────────────────────────┼─────────────────────────────────┐
│                     Electron Renderer                         │
│  ┌─────────────────────────┼───────────────────────────────┐ │
│  │                    React App                             │ │
│  │  ┌──────────┐  ┌────────┴───────┐  ┌───────────────┐  │ │
│  │  │  Pages   │  │   Components   │  │  Zustand      │  │ │
│  │  │          │  │                │  │  Stores       │  │ │
│  │  │ Home     │  │ Calendar       │  │  - uiStore    │  │ │
│  │  │ Calendar │  │ Records        │  │  - recordStore│  │ │
│  │  │ Projects │  │ Finance        │  │  - authStore  │  │ │
│  │  │ Finance  │  │ Layout         │  │  - accountBook│  │ │
│  │  │ Notes    │  │ Common         │  │    Store      │  │ │
│  │  │ Settings │  │                │  │               │  │ │
│  │  └──────────┘  └────────────────┘  └───────────────┘  │ │
│  └────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Utilities                                               │ │
│  │  date.ts | finance.ts | i18n.ts                          │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

## 📦 Component Hierarchy

```
App
├── LoginPage (when not authenticated)
│   ├── Social Login Buttons
│   └── Offline Mode Button
│
└── AppShell (when authenticated)
    ├── Sidebar (if navMode === 'sidebar')
    │   ├── Navigation Items
    │   ├── Settings Button
    │   └── User Avatar + Logout
    │
    ├── Main Content
    │   ├── DateTimeDisplay (live clock)
    │   ├── HomePage
    │   ├── CalendarPage
    │   │   ├── MonthView
    │   │   ├── WeekView
    │   │   └── DayView
    │   ├── ProjectsPage
    │   ├── FinancePage
    │   ├── NotesPage
    │   └── SettingsPage
    │
    ├── BottomDock (if navMode === 'sidebar')
    │   └── Context-aware quick actions
    │
    ├── FilterPanel (right side)
    │   ├── Search
    │   ├── Category filters
    │   ├── Records list (click to edit)
    │   ├── Overlap detection
    │   ├── Holiday detection
    │   └── Statistics
    │
    └── RecordForm (modal)
```

---

## 🗄️ Data Flow

```
User Action
    │
    ▼
Component (React)
    │
    ├──► Zustand Store (state update)
    │         │
    │         ▼
    │    IPC (window.electronAPI)
    │         │
    │         ▼
    │    Main Process (electron/main.ts)
    │         │
    │         ▼
    │    SQLite Database
    │
    └──► UI Update (re-render)
```

---

## 🗃️ Database Schema

### records
```sql
CREATE TABLE records (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,        -- event/task/finance/note/reminder/goal
  owner TEXT,
  createdBy TEXT,
  color TEXT,
  icon TEXT,
  -- Calendar
  startDate TEXT,
  endDate TEXT,
  allDay INTEGER DEFAULT 0,
  timezone TEXT,
  -- Finance
  amount REAL,
  financeType TEXT,              -- income/expense/transfer/savings
  accountBookId TEXT,
  -- Plan
  progress INTEGER DEFAULT 0,
  milestones TEXT,
  deadline TEXT,
  -- Reminder
  reminderTime TEXT,
  repeat TEXT,
  notification INTEGER DEFAULT 0,
  -- Note
  content TEXT,
  tags TEXT,
  -- Relations
  parentId TEXT,
  relatedRecordIds TEXT,
  -- Timestamps
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
```

### account_books
```sql
CREATE TABLE account_books (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,            -- daily_wallet/savings_pool/loan/credit
  targetAmount REAL,
  targetDate TEXT,
  color TEXT,
  icon TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
```

### settings
```sql
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

---

## 🔌 IPC API

### Records
```
records:getAll           -> Record[]
records:getById          -> Record
records:create           -> Record
records:update           -> Record
records:delete           -> { success }
records:deleteMultiple   -> { success }
records:getByDateRange   -> Record[]
```

### Account Books
```
accountBooks:getAll      -> AccountBook[]
accountBooks:create      -> AccountBook
accountBooks:update      -> AccountBook
accountBooks:delete      -> { success }
```

### Settings
```
settings:get(key)        -> string
settings:set(key, value) -> void
```

### Data portability
```
data:exportJson          -> { canceled, filePath? }
data:exportRecordsCsv    -> { canceled, filePath? }
data:import              -> { canceled, type?, imported? }
```

JSON exports/imports the complete SQLite dataset. CSV exports/imports records only; CSV imports merge records by `id`.

### Auth
```
auth:loginWithProvider   -> User
auth:logout              -> { success }
auth:getUser             -> User | null
```

### Notifications
```
notifications:show       -> void
```

---

## 🎨 UI Architecture

### Layout Modes
```
┌─ Sidebar Mode ──────────────┐    ┌─ Dock Mode ─────────────────┐
│ [Sidebar] [Content] [Filter]│    │ [Content] [Filter + Dock]    │
│                             │    │                              │
└─────────────────────────────┘    └──────────────────────────────┘
```

### Filter Panel Modes
```
┌─ Side ──────┐  ┌─ Overlay ─────┐  ┌─ Hidden ────────┐
│ [Filter]    │  │      [Filter] │  │ [Content]       │
│ [Records]   │  │  [Records]    │  │                 │
│ [Stats]     │  │  [Stats]      │  │  [Filter btn]   │
└─────────────┘  └───────────────┘  └─────────────────┘
```

### Display Density
```
┌─ Compact ──┐  ┌─ Normal ─────┐  ┌─ Comfortable ─┐
│ padding: 8 │  │ padding: 12  │  │ padding: 16   │
│ font: 13   │  │ font: 14     │  │ font: 15      │
│ icon: 16   │  │ icon: 18     │  │ icon: 20      │
└────────────┘  └──────────────┘  └───────────────┘
```

---

## 🔒 Security

| Feature | Implementation |
|---------|---------------|
| OAuth 2.0 | PKCE flow for each provider |
| CSRF Protection | State parameter in OAuth |
| Data Storage | SQLite (local only) |
| IPC Security | contextIsolation: true |
| Node Integration | nodeIntegration: false |

---

*อัปเดตล่าสุด: 20 สิงหาคม 2569*
