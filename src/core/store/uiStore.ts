import { create } from 'zustand'
import { Settings, defaultSettings, DisplayDensity, NavMode, WeekStartDay, ClockFormat, FilterMode, RecordFilters } from '../types/record'
import { loadFromStorage, saveToStorage } from './storage'

export type Theme = 'dark' | 'light'

type ViewMode = 'month' | 'week' | 'day'
export type ActivePage = 'onboarding' | 'home' | 'calendar' | 'projects' | 'wizard' | 'kanban' | 'todos' | 'finance' | 'notes' | 'settings' | 'accounts' | 'linebot' | 'line-sim' | 'data-manager'

// Keys persisted to localStorage
const LS_KEYS = [
  'sidebarPosition', 'sidebarMode', 'bottomDockMode', 'displayDensity',
  'navMode', 'weekStartDay', 'showClock', 'clockFormat', 'filterMode', 'theme', 'dockOrder'
] as const

interface UIState {
  // Sidebar
  sidebarPosition: Settings['sidebarPosition']
  sidebarMode: Settings['sidebarMode']
  isSidebarHovered: boolean
  
  // Bottom Dock
  bottomDockMode: Settings['bottomDock']
  isDockHovered: boolean
  dockOrder: string[]
  
  // Active page
  activePage: ActivePage
  
  // Calendar
  calendarView: ViewMode
  selectedDate: Date
  selectedDateRange: { start: Date; end: Date } | null
  selectedCalendarDates: Date[]
  
  // Modal
  isRecordFormOpen: boolean
  editingRecordId: string | null
  challengeEntryEventId: string | null
  challengeEntryDate: string | null
  
  // Record form
  recordFormCategory: string
  
  // Actions
  setSidebarPosition: (position: Settings['sidebarPosition']) => void
  setSidebarMode: (mode: Settings['sidebarMode']) => void
  setSidebarHovered: (hovered: boolean) => void
  setBottomDockMode: (mode: Settings['bottomDock']) => void
  setDockHovered: (hovered: boolean) => void
  setDockOrder: (order: string[]) => void
  moveDockItem: (fromIndex: number, toIndex: number) => void
  setDisplayDensity: (density: DisplayDensity) => void
  setNavMode: (mode: NavMode) => void
  setActivePage: (page: ActivePage) => void
  setCalendarView: (view: ViewMode) => void
  setSelectedDate: (date: Date) => void
  setSelectedDateRange: (range: { start: Date; end: Date } | null) => void
  setSelectedCalendarDates: (dates: Date[]) => void
  selectedFilters: RecordFilters
  setSelectedFilters: (updates: Partial<RecordFilters>) => void
  resetFilters: () => void
  openRecordForm: (category?: string, recordId?: string) => void
  closeRecordForm: () => void
  openChallengeEntry: (eventId: string, date: string) => void
  closeChallengeEntry: () => void
  
  // Display Density
  displayDensity: DisplayDensity
  
  // Navigation Mode
  navMode: NavMode
  
  // Week Start Day
  weekStartDay: WeekStartDay
  setWeekStartDay: (day: WeekStartDay) => void
  
  // Clock
  showClock: boolean
  clockFormat: ClockFormat
  setShowClock: (show: boolean) => void
  setClockFormat: (format: ClockFormat) => void
  
  // Theme
  theme: Theme
  setTheme: (theme: Theme) => void

  // Event Sidebar
  isEventSidebarCollapsed: boolean
  setEventSidebarCollapsed: (collapsed: boolean) => void
  toggleEventSidebar: () => void
  selectedSidebarCards: string[]
  setSelectedSidebarCards: (ids: string[]) => void

  // Filter Panel
  filterMode: FilterMode
  isFilterOpen: boolean
  setFilterMode: (mode: FilterMode) => void
  setFilterOpen: (open: boolean) => void
  toggleFilter: () => void
  
  // Settings persistence
  loadSettings: () => void
  saveSettings: () => void
}

// Save settings to localStorage (used when electronAPI is not available)
function saveSettingsToLS(state: UIState) {
  if (!window.electronAPI) {
    LS_KEYS.forEach((key) => {
      saveToStorage(`setting:${key}`, (state as any)[key])
    })
  }
}

// Load settings from localStorage
function loadSettingsFromLS(): Partial<UIState> {
  const result: Record<string, any> = {}
  LS_KEYS.forEach((key) => {
    const val = loadFromStorage<any>(`setting:${key}`, undefined)
    if (val !== undefined) result[key] = val
  })
  return result as Partial<UIState>
}

export const useUIStore = create<UIState>((set, get) => {
  // Load persisted settings from localStorage for browser mode
  const persisted = loadSettingsFromLS()
  const navigationDefaultVersion = loadFromStorage<string>('setting:navigationDefaultVersion', '')
  const useDockAsDefault = navigationDefaultVersion !== '2'
  if (useDockAsDefault) saveToStorage('setting:navigationDefaultVersion', '2')

  return {
    // Sidebar defaults (overridden by persisted if available)
    sidebarPosition: persisted.sidebarPosition ?? defaultSettings.sidebarPosition,
    sidebarMode: persisted.sidebarMode ?? defaultSettings.sidebarMode,
    isSidebarHovered: false,
    
    // Bottom dock
    bottomDockMode: persisted.bottomDockMode ?? defaultSettings.bottomDock,
    isDockHovered: false,
    dockOrder: (persisted.dockOrder as string[]) || ['home', 'calendar', 'kanban', 'todos', 'finance', 'accounts', 'notes', 'linebot', 'line-sim', 'data-manager', 'settings'],
    
    // Display Density
    displayDensity: persisted.displayDensity ?? defaultSettings.displayDensity,
    navMode: useDockAsDefault ? 'dock' : (persisted.navMode ?? defaultSettings.navMode),
    
    // Week Start Day
    weekStartDay: persisted.weekStartDay ?? defaultSettings.weekStartDay,
    
    // Clock
    showClock: persisted.showClock ?? defaultSettings.showClock,
    clockFormat: persisted.clockFormat ?? defaultSettings.clockFormat,
    
    // Theme
    theme: (persisted.theme as Theme) ?? 'dark',

    // Event Sidebar
    isEventSidebarCollapsed: persisted.isEventSidebarCollapsed ?? false,
    selectedSidebarCards: [],

    // Filter Panel
    filterMode: persisted.filterMode ?? defaultSettings.filterMode,
    isFilterOpen: true,
    
    // Active page (show onboarding for first-time users)
    activePage: (typeof window !== 'undefined' && localStorage.getItem('mydesk-onboarding-completed') === 'true') ? 'home' : 'onboarding',
    
    // Calendar
    calendarView: 'month',
    selectedDate: new Date(),
    selectedDateRange: null,
    selectedCalendarDates: [],
    selectedFilters: {
      searchQuery: '',
      selectedCategories: [],
      selectedCustomCategories: [],
      selectedUsers: [],
      selectedFinanceTypes: [],
      dateStart: '',
      dateEnd: '',
      showFinanceOnly: false,
      showHolidayOverlaps: false,
      showAppointmentOverlaps: false,
    },
    
    // Modal
    isRecordFormOpen: false,
    editingRecordId: null,
    challengeEntryEventId: null,
    challengeEntryDate: null,
    
    // Record form
    recordFormCategory: 'event',
    
    // Actions
    setSidebarPosition: (position) => {
      set({ sidebarPosition: position })
      get().saveSettings()
    },
    
    setSidebarMode: (mode) => {
      set({ sidebarMode: mode })
      get().saveSettings()
    },
    
    setSidebarHovered: (hovered) => {
      set({ isSidebarHovered: hovered })
    },
    
    setBottomDockMode: (mode) => {
      set({ bottomDockMode: mode })
      get().saveSettings()
    },
    
    setDockHovered: (hovered) => {
      set({ isDockHovered: hovered })
    },
    
    setDockOrder: (order) => {
      set({ dockOrder: order })
      saveToStorage('setting:dockOrder', JSON.stringify(order))
    },
    
    moveDockItem: (fromIndex, toIndex) => {
      const { dockOrder } = get()
      const newOrder = [...dockOrder]
      const [moved] = newOrder.splice(fromIndex, 1)
      newOrder.splice(toIndex, 0, moved)
      set({ dockOrder: newOrder })
      saveToStorage('setting:dockOrder', JSON.stringify(newOrder))
    },
    
    setDisplayDensity: (density: DisplayDensity) => {
      set({ displayDensity: density })
      get().saveSettings()
    },
    
    setNavMode: (mode: NavMode) => {
      set({ navMode: mode })
      get().saveSettings()
    },
    
    setWeekStartDay: (day: WeekStartDay) => {
      set({ weekStartDay: day })
      get().saveSettings()
    },
    
    setShowClock: (show: boolean) => {
      set({ showClock: show })
      get().saveSettings()
    },
    
    setClockFormat: (fmt: ClockFormat) => {
      set({ clockFormat: fmt })
      get().saveSettings()
    },
    
    setTheme: (theme: Theme) => {
      set({ theme })
      get().saveSettings()
    },

    setEventSidebarCollapsed: (collapsed: boolean) => {
      set({ isEventSidebarCollapsed: collapsed })
    },
    
    toggleEventSidebar: () => {
      set(state => ({ isEventSidebarCollapsed: !state.isEventSidebarCollapsed }))
    },

    setSelectedSidebarCards: (ids: string[]) => {
      set({ selectedSidebarCards: ids })
    },

    setFilterMode: (mode: FilterMode) => {
      set({ filterMode: mode })
      get().saveSettings()
    },
    
    setFilterOpen: (open: boolean) => {
      set({ isFilterOpen: open })
    },
    
    toggleFilter: () => {
      set((state) => ({ isFilterOpen: !state.isFilterOpen }))
    },
    
    setActivePage: (page) => set({ activePage: page }),
    
    setCalendarView: (view) => set({ calendarView: view }),
    
    setSelectedDate: (date) => set({ selectedDate: date }),
    
    setSelectedDateRange: (range) => set({ selectedDateRange: range }),
    setSelectedCalendarDates: (dates) => set({ selectedCalendarDates: dates }),
    setSelectedFilters: (updates) => set(state => ({ selectedFilters: { ...state.selectedFilters, ...updates } })),
    resetFilters: () => set({ selectedFilters: {
      searchQuery: '', selectedCategories: [], selectedCustomCategories: [], selectedUsers: [], selectedFinanceTypes: [],
      dateStart: '', dateEnd: '', showFinanceOnly: false, showHolidayOverlaps: false, showAppointmentOverlaps: false,
    } }),
    
    openRecordForm: (category, recordId) => {
      set({ 
        isRecordFormOpen: true, 
        recordFormCategory: category || 'event',
        editingRecordId: recordId || null
      })
    },
    
    closeRecordForm: () => {
      set({ 
        isRecordFormOpen: false,
        editingRecordId: null 
      })
    },
    openChallengeEntry: (eventId, date) => set({ challengeEntryEventId: eventId, challengeEntryDate: date }),
    closeChallengeEntry: () => set({ challengeEntryEventId: null, challengeEntryDate: null }),
    
    loadSettings: async () => {
      if (window.electronAPI) {
        const sidebarPos = await window.electronAPI.settings.get('sidebarPosition')
        const sidebarMod = await window.electronAPI.settings.get('sidebarMode')
        const bottomDock = await window.electronAPI.settings.get('bottomDock')
        const density = await window.electronAPI.settings.get('displayDensity')
        const nav = await window.electronAPI.settings.get('navMode')
        const navVersion = await window.electronAPI.settings.get('navigationDefaultVersion')
        const useDockDefault = navVersion !== '2'
        if (useDockDefault) await window.electronAPI.settings.set('navigationDefaultVersion', '2')
        const weekStart = await window.electronAPI.settings.get('weekStartDay')
        
        const theme = ((await window.electronAPI.settings.get('theme')) as Theme) || 'dark'
        set({
          sidebarPosition: (sidebarPos as Settings['sidebarPosition']) || defaultSettings.sidebarPosition,
          sidebarMode: (sidebarMod as Settings['sidebarMode']) || defaultSettings.sidebarMode,
          bottomDockMode: defaultSettings.bottomDock,
          displayDensity: (density as DisplayDensity) || defaultSettings.displayDensity,
          navMode: 'dock',
          weekStartDay: (weekStart as unknown as WeekStartDay) ?? defaultSettings.weekStartDay,
          showClock: (await window.electronAPI.settings.get('showClock')) !== 'false',
          clockFormat: ((await window.electronAPI.settings.get('clockFormat')) as ClockFormat) || defaultSettings.clockFormat,
          theme
        })
      }
      // In browser mode settings are already loaded from localStorage in the creator
    },
    
    saveSettings: async () => {
      const state = get()
      if (window.electronAPI) {
        await window.electronAPI.settings.set('sidebarPosition', state.sidebarPosition)
        await window.electronAPI.settings.set('sidebarMode', state.sidebarMode)
        await window.electronAPI.settings.set('bottomDock', state.bottomDockMode)
        await window.electronAPI.settings.set('displayDensity', state.displayDensity)
        await window.electronAPI.settings.set('navMode', state.navMode)
        await window.electronAPI.settings.set('navigationDefaultVersion', '2')
        await window.electronAPI.settings.set('weekStartDay', String(state.weekStartDay))
        await window.electronAPI.settings.set('showClock', String(state.showClock))
        await window.electronAPI.settings.set('clockFormat', state.clockFormat)
        await window.electronAPI.settings.set('filterMode', state.filterMode)
        await window.electronAPI.settings.set('theme', state.theme)
      } else {
        saveSettingsToLS(state)
      }
    }
  }
})
