// Record Categories
export type RecordCategory = 
  | 'event' 
  | 'task' 
  | 'finance' 
  | 'note' 
  | 'reminder' 
  | 'goal'

export type ChallengeType = 'currency' | 'number' | 'boolean'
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
  // Calendar fields
  startDate?: string
  endDate?: string
  allDay?: boolean
  timezone?: string
  
  // Finance fields
  amount?: number
  financeType?: FinanceType
  accountBookId?: string
  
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
  challengeUnit?: string
  participantIds?: string[]
  activeDates?: string[]
  customCategoryId?: string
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
  weekStartDay: 1 as WeekStartDay,
  showClock: true,
  clockFormat: '24h' as ClockFormat,
  filterMode: 'side' as FilterMode
}
