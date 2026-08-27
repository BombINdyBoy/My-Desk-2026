// Record Categories
export type RecordCategory = 
  | 'event' 
  | 'task' 
  | 'finance' 
  | 'note' 
  | 'reminder' 
  | 'goal'

// ============ NEW: Record Type & SubType ============
// แยกประเภทข้อมูลชัดเจนขึ้น สำหรับ Desktop + Mobile

export type RecordType = 'goal' | 'event' | 'plan' | 'finance' | 'note'

export type RecordSubType = 
  // Goal subtypes
  | 'financial_goal'    // เป้าหมายการเงิน
  | 'activity_goal'     // เป้าหมายกิจกรรม
  // Event subtypes  
  | 'appointment'       // นัดหมาย
  | 'deadline'          // กำหนดส่ง
  | 'reminder'          // แจ้งเตือน
  // Plan subtypes
  | 'task'              // งาน
  | 'milestone'         // จุดสำคัญ
  // Finance subtypes
  | 'income'            // รายรับ
  | 'expense'           // รายจ่าย
  | 'transfer'          // โอนเงิน
  // Note (no subtype)
  | undefined



export type ChallengeType = 'currency' | 'number' | 'day' | 'boolean'
export type ChallengeAggregation = 'sum' | 'count'

export interface CustomCategory {
  id: string
  name: string
  icon: string
  color: string
  createdBy?: string
  createdAt: string
  updatedAt: string
}

export interface ChallengeEntry {
  id: string
  eventId: string
  userId: string
  entryDate: string
  numericValue?: number
  booleanValue?: boolean
  note?: string
  createdAt: string
  updatedAt: string
}

// Finance Types
export type FinanceType = 'income' | 'expense' | 'transfer' | 'savings'

// Account Book Types
export type AccountBookType = 'daily_wallet' | 'savings_pool' | 'loan' | 'credit'

// Repeat Types
export type RepeatType = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'

// Display Density
export type DisplayDensity = 'compact' | 'normal' | 'comfortable'

// Navigation Mode
export type NavMode = 'sidebar' | 'dock' 

// Week Start Day (0 = Sunday, 1 = Monday)
export type WeekStartDay = 0 | 1

// Clock Format
export type ClockFormat = '24h' | '12h'

// Filter Panel Mode
export type FilterMode = 'side' | 'overlay' | 'hidden'

export interface RecordFilters {
  searchQuery: string
  selectedCategories: string[]
  selectedCustomCategories: string[]
  selectedUsers: string[]
  selectedFinanceTypes: FinanceType[]
  dateStart: string
  dateEnd: string
  showFinanceOnly: boolean
  showHolidayOverlaps: boolean
  showAppointmentOverlaps: boolean
}

// Base Record (always present)
export interface BaseRecord {
  id: string
  title: string
  description?: string
  category: RecordCategory
  owner?: string
  createdBy?: string
  color?: string
  icon?: string
  createdAt: string
  updatedAt: string
}

// Function Modules (attachable to records)
export interface FinanceModule {
  amount: number
  financeType: FinanceType
  accountBookId?: string
}

export interface CalendarModule {
  startDate: string
  endDate: string
  allDay: boolean
  timezone?: string
}

export interface PlanModule {
  progress: number
  milestones?: string[]
  deadline?: string
}

export interface ReminderModule {
  reminderTime: string
  repeat: RepeatType
  notification: boolean
}

export interface NoteModule {
  content: string
  tags?: string[]
}

// Complete Record (union of all modules)
export interface Record extends BaseRecord {
  /** Modules enabled on this record. category remains the primary module. */
  modules?: RecordCategory[]
  
  // ============ NEW: Type > SubType ============
  /** ประเภทหลัก: goal, event, plan, finance, note */
  recordType?: RecordType
  /** ประเภทย่อย: financial_goal, appointment, task, income, expense ฯลฯ */
  recordSubType?: RecordSubType
  
  // Calendar fields
  /** Events: วันเริ่ม | Finance: วันที่ทำธุรกรรม (ไม่มี endDate) */
  startDate?: string
  /** Events: วันสิ้นสุด (Finance ไม่ใช้ field นี้) */
  endDate?: string
  allDay?: boolean
  timezone?: string
  
  // Finance fields
  amount?: number
  financeType?: FinanceType
  accountBookId?: string
  // Bank account info
  bankAccountId?: string
  bankName?: string
  accountName?: string
  accountNumber?: string
  
  // Plan fields
  progress?: number
  milestones?: string
  deadline?: string
  
  // Reminder fields
  reminderTime?: string
  repeat?: RepeatType
  notification?: boolean
  
  // Note fields
  content?: string
  tags?: string
  
  // Skip dates (days disabled/excluded from this event)
  skipDates?: string[]
  
  // Relations
  parentId?: string
  relatedRecordIds?: string

  /** Active Event / Challenge fields */
  challengeType?: ChallengeType
  challengeAggregation?: ChallengeAggregation
  targetValue?: number
  targetValueMin?: number
  challengeUnit?: string
  participantIds?: string[]
  activeDates?: string[]
  customCategoryId?: string
  /** Event history */
  completedAt?: string
  isCompleted?: boolean
  
  // Daily count tracking (for goals like "วิ่ง 5 รอบ/วัน")
  dailyCounts?: { [date: string]: number }
}

// Record with computed properties for UI
export interface RecordWithComputed extends Record {
  hasFinance: boolean
  hasCalendar: boolean
  hasPlan: boolean
  hasReminder: boolean
  hasNote: boolean
  isMultiFunction: boolean
}

// Account Book
export interface AccountBook {
  id: string
  name: string
  type: AccountBookType
  targetAmount?: number
  targetDate?: string
  color?: string
  icon?: string
  createdAt: string
  updatedAt: string
}

// Account Book with computed stats
export interface AccountBookWithStats extends AccountBook {
  totalIncome: number
  totalExpense: number
  balance: number
  transactionCount: number
  progress?: number // For savings goals
}

// Settings
export interface Settings {
  sidebarPosition: 'left' | 'right'
  sidebarMode: 'auto' | 'icons' | 'labels' | 'hidden'
  bottomDock: 'show' | 'hide' | 'auto'
  language: 'th' | 'en'
  theme: 'dark' | 'light'
  displayDensity: DisplayDensity
  navMode: NavMode
  weekStartDay: WeekStartDay
  showClock: boolean
  clockFormat: ClockFormat
  filterMode: FilterMode
}

// Default Settings
export const defaultSettings: Settings = {
  sidebarPosition: 'left',
  sidebarMode: 'auto',
  bottomDock: 'show',
  language: 'th',
  theme: 'dark',
  displayDensity: 'compact',
  navMode: 'dock',
  weekStartDay: 0 as WeekStartDay,
  showClock: true,
  clockFormat: '24h' as ClockFormat,
  filterMode: 'side' as FilterMode
}

// ============ Record Type & SubType Labels ============
// Defined AFTER interfaces to avoid shadowing

type RecordTypeLabel = { label: string; icon: string; color: string; subTypes: RecordSubType[] }

export const RECORD_TYPE_LABELS: {
  goal: RecordTypeLabel; event: RecordTypeLabel; plan: RecordTypeLabel; finance: RecordTypeLabel; note: RecordTypeLabel
} = {
  goal: {
    label: 'เป้าหมาย',
    icon: '🎯',
    color: '#06b6d4',
    subTypes: ['financial_goal', 'activity_goal'],
  },
  event: {
    label: 'อีเว้นต์',
    icon: '📅',
    color: '#8b5cf6',
    subTypes: ['appointment', 'deadline', 'reminder'],
  },
  plan: {
    label: 'แผนงาน',
    icon: '📋',
    color: '#f59e0b',
    subTypes: ['task', 'milestone'],
  },
  finance: {
    label: 'การเงิน',
    icon: '💰',
    color: '#10b981',
    subTypes: ['income', 'expense', 'transfer'],
  },
  note: {
    label: 'บันทึก',
    icon: '📝',
    color: '#64748b',
    subTypes: [undefined],
  },
}

type RecordSubTypeLabel = { label: string; icon: string; color: string }

export const RECORD_SUBTYPE_LABELS: {
  financial_goal: RecordSubTypeLabel; activity_goal: RecordSubTypeLabel;
  appointment: RecordSubTypeLabel; deadline: RecordSubTypeLabel; reminder: RecordSubTypeLabel;
  task: RecordSubTypeLabel; milestone: RecordSubTypeLabel;
  income: RecordSubTypeLabel; expense: RecordSubTypeLabel; transfer: RecordSubTypeLabel;
} = {
  financial_goal: { label: 'เป้าหมายการเงิน', icon: '💰', color: '#10b981' },
  activity_goal: { label: 'เป้าหมายกิจกรรม', icon: '🏃', color: '#06b6d4' },
  appointment: { label: 'นัดหมาย', icon: '📅', color: '#8b5cf6' },
  deadline: { label: 'กำหนดส่ง', icon: '⏰', color: '#ef4444' },
  reminder: { label: 'แจ้งเตือน', icon: '🔔', color: '#f59e0b' },
  task: { label: 'งาน', icon: '☑️', color: '#3b82f6' },
  milestone: { label: 'จุดสำคัญ', icon: '🏁', color: '#8b5cf6' },
  income: { label: 'รายรับ', icon: '📈', color: '#10b981' },
  expense: { label: 'รายจ่าย', icon: '📉', color: '#ef4444' },
  transfer: { label: 'โอนเงิน', icon: '🔄', color: '#3b82f6' },
}
