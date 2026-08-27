import React, { useState, useMemo, useEffect, useCallback } from 'react'
import {
  Calendar, Target, FileText, Bell, Wallet, ChevronDown, ChevronUp,
  Plus, Clock, Filter, X, Search, AlertTriangle,
  Trash2, Palette, TrendingUp, TrendingDown,
  BarChart3, PanelLeftClose, PanelLeftOpen, ArrowRightLeft,
  ChevronUp as ArrowUp, ChevronDown as ArrowDown, UserRound, Cake, Briefcase, PlusCircle,
  Grid3x3, List
} from 'lucide-react'
import { useUIStore, ActivePage } from '../../core/store/uiStore'
import { useRecordStore } from '../../core/store/recordStore'
import { useUserStore } from '../../core/store/userStore'
import { useChallengeStore } from '../../core/store/challengeStore'
import { useCustomCategoryStore } from '../../core/store/customCategoryStore'
import { useAuthStore } from '../../core/store/authStore'
import { Record as RecordType } from '../../core/types/record'
import { recordOverlapsDate, parseISO, format } from '../../core/utils/date'
import { filterRecords } from '../../core/utils/recordFilters'
import { recordIsActiveOnDate, recordVisibleTo } from '../../core/utils/recordFilters'
import { th } from 'date-fns/locale'

const categoryConfig: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  event: { icon: <Calendar size={14} />, label: 'เหตุการณ์', color: '#6c5ce7' },
  task: { icon: <Target size={14} />, label: 'งาน', color: '#00b894' },
  finance: { icon: <Wallet size={14} />, label: 'การเงิน', color: '#fdcb6e' },
  note: { icon: <FileText size={14} />, label: 'บันทึก', color: '#74b9ff' },
  reminder: { icon: <Bell size={14} />, label: 'แจ้งเตือน', color: '#fd79a8' },
}

// Map activePage to category filter
const pageToCategory: Partial<Record<ActivePage, string[]>> = {
  home: ['event', 'task', 'note', 'reminder', 'finance'],
  calendar: ['event'],
  projects: ['task', 'goal'],
  finance: ['finance', 'event'],
  notes: ['note', 'reminder'],
  kanban: ['task'],
  wizard: ['event', 'task'],
}

// Thai holidays 2569
const thaiHolidays: { [key: string]: string } = {
  '2026-01-01': 'วันขึ้นปีใหม่',
  '2026-01-13': 'วันเด็กแห่งชาติ',
  '2026-02-16': 'วันมาฆบูชา',
  '2026-04-06': 'วันจักรี',
  '2026-04-13': 'วันสงกรานต์',
  '2026-04-14': 'วันสงกรานต์',
  '2026-04-15': 'วันสงกรานต์',
  '2026-05-01': 'วันแรงงานแห่งชาติ',
  '2026-05-04': 'วันฉัตรมงคล',
  '2026-05-11': 'วันวิสาขบูชา',
  '2026-06-03': 'วันเฉลิมฯ สมเด็จพระราชินี',
  '2026-07-10': 'วันอาสาฬหบูชา',
  '2026-07-11': 'วันเข้าพรรษา',
  '2026-07-28': 'วันเฉลิมฯ พระบาทสมเด็จพระเจ้าอยู่หัว',
  '2026-08-12': 'วันแม่แห่งชาติ',
  '2026-10-13': 'วันคล้ายวันสวรรคต ร.9',
  '2026-10-23': 'วันปิยมหาราช',
  '2026-10-25': 'วัน绹งชาติ',
  '2026-12-05': 'วันพ่อแห่งชาติ',
  '2026-12-10': 'วันรัฐธรรมนูญ',
}

function dateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Live clock hook */
function useClock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])
  return now
}

/** Card priority store key */
const CARD_PRIORITY_KEY = 'mydesk:sidebarCardPriority'
const PERSONAL_DAYS_OFF_KEY = 'mydesk:personalDaysOff'

interface PersonalDayOff {
  id: string
  name: string
  startDate: string
  endDate: string
}

function loadCardPriority(): string[] {
  try {
    const raw = localStorage.getItem(CARD_PRIORITY_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function saveCardPriority(ids: string[]) {
  localStorage.setItem(CARD_PRIORITY_KEY, JSON.stringify(ids))
}

function loadPersonalDaysOff(): PersonalDayOff[] {
  try {
    const raw = localStorage.getItem(PERSONAL_DAYS_OFF_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

export function EventSidebar() {
  const {
    selectedDate, setSelectedDate, activePage, openRecordForm, calendarView, setCalendarView,
    selectedFilters, setSelectedFilters, resetFilters, toggleFilter,
    isEventSidebarCollapsed, toggleEventSidebar,
    isFilterOpen, toggleFilter: toggleFilterPanel,
    selectedSidebarCards, setSelectedSidebarCards
  } = useUIStore()
  const { records } = useRecordStore()
  const { users } = useUserStore()
  const { entries: challengeEntries } = useChallengeStore()
  const { categories: customCategories } = useCustomCategoryStore()
  const { user: authUser } = useAuthStore()
  const currentProfileId = authUser?.profileId || 'user1'

  const now = useClock()

  const [searchQuery, setSearchQuery] = useState('')
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['event', 'task'])
  const [showFilter, setShowFilter] = useState(false)
  const [personalDaysOff, setPersonalDaysOff] = useState<PersonalDayOff[]>(loadPersonalDaysOff)
  const [showDayOffForm, setShowDayOffForm] = useState(false)
  const [dayOffName, setDayOffName] = useState('')
  const [dayOffStart, setDayOffStart] = useState(dateKey(selectedDate))
  const [dayOffEnd, setDayOffEnd] = useState(dateKey(selectedDate))
  // Use selectedSidebarCards from uiStore for external control (filter panel)
  const selectedCardIds = selectedSidebarCards
  const [cardPriority, setCardPriority] = useState<string[]>(loadCardPriority)

  const visibleRecords = useMemo(
    () => filterRecords(records, selectedFilters, currentProfileId),
    [records, selectedFilters, currentProfileId]
  )

  // Filter records by activePage category
  const allowedCategories = pageToCategory[activePage] || ['event', 'task', 'note', 'reminder', 'finance']

  // Get records for selected date
  const dayRecords = useMemo(() => {
    return visibleRecords.filter(r =>
      recordOverlapsDate(r, selectedDate) &&
      recordVisibleTo(r, currentProfileId) &&
      recordIsActiveOnDate(r, selectedDate) &&
      allowedCategories.includes(r.category)
    )
  }, [visibleRecords, selectedDate, currentProfileId, allowedCategories])

  // Group by category (filtered by activePage)
  const groupedByCategory = useMemo(() => {
    const groups: { [key: string]: RecordType[] } = {}
    for (const cat of allowedCategories) {
      groups[cat] = []
    }
    for (const r of dayRecords) {
      if (groups[r.category]) groups[r.category].push(r)
    }
    return groups
  }, [dayRecords, allowedCategories])

  // Challenge progress for the day
  const challengeLookup = useMemo(() => {
    const map: { [eventId: string]: { [date: string]: typeof challengeEntries } } = {}
    for (const entry of challengeEntries) {
      if (!map[entry.eventId]) map[entry.eventId] = {}
      if (!map[entry.eventId][entry.entryDate]) map[entry.eventId][entry.entryDate] = []
      map[entry.eventId][entry.entryDate].push(entry)
    }
    return map
  }, [challengeEntries])

  // All active events for sidebar display (filtered by activePage context)
  const allActiveEvents = useMemo(() => {
    return visibleRecords.filter(r => {
      // Skip completed events (show them in history section)
      if (r.isCompleted) return false
      
      // Must be visible to current user
      if (!recordVisibleTo(r, currentProfileId)) return false
      
      // Finance page: show events with finance module or savings goals
      if (activePage === 'finance') {
        return (r.category === 'event' || r.category === 'finance') &&
               (r.amount !== undefined || r.financeType || r.challengeType === 'currency')
      }
      
      // Notes page: show notes and reminders
      if (activePage === 'notes') {
        return r.category === 'note' || r.category === 'reminder'
      }
      
      // Projects page: show tasks and goals
      if (activePage === 'projects' || activePage === 'kanban') {
        return r.category === 'task' || r.category === 'goal'
      }
      
      // Home/Calendar: show all events with challenge type or date range
      if (activePage === 'home' || activePage === 'calendar') {
        return r.category === 'event' && (r.challengeType || (r.startDate && r.endDate))
      }
      
      // Default: show events
      return r.category === 'event'
    })
  }, [visibleRecords, currentProfileId, activePage])

  // Completed events (event history)
  const completedEvents = useMemo(() => {
    return visibleRecords.filter(r => {
      if (!r.isCompleted) return false
      if (!recordVisibleTo(r, currentProfileId)) return false
      if (activePage === 'home' || activePage === 'calendar') {
        return r.category === 'event' && (r.challengeType || (r.startDate && r.endDate))
      }
      return r.category === 'event'
    })
  }, [visibleRecords, currentProfileId, activePage])

  // Detect overlapping events (events whose date ranges overlap)
  const overlappingGroups = useMemo(() => {
    const groups: string[][] = []
    const visited = new Set<string>()
    for (const a of allActiveEvents) {
      if (!a.startDate || !a.endDate || visited.has(a.id)) continue
      const group: string[] = [a.id]
      const aStart = new Date(a.startDate).getTime()
      const aEnd = new Date(a.endDate).getTime()
      for (const b of allActiveEvents) {
        if (a.id === b.id || !b.startDate || !b.endDate || visited.has(b.id)) continue
        const bStart = new Date(b.startDate).getTime()
        const bEnd = new Date(b.endDate).getTime()
        // Check overlap: a.start <= b.end && b.start <= a.end
        if (aStart <= bEnd && bStart <= aEnd) {
          group.push(b.id)
        }
      }
      if (group.length > 1) {
        for (const id of group) visited.add(id)
        groups.push(group)
      }
    }
    return groups
  }, [allActiveEvents])

  // Set of all overlapping record IDs
  const overlappingIds = useMemo(() => {
    const set = new Set<string>()
    for (const group of overlappingGroups) {
      for (const id of group) set.add(id)
    }
    return set
  }, [overlappingGroups])

  // Get overlapping group for a record
  const getOverlappingGroup = useCallback((recordId: string): string[] => {
    return overlappingGroups.find(g => g.includes(recordId)) || []
  }, [overlappingGroups])

  // Event cards with per-user progress
  const eventCards = useMemo(() => {
    return allActiveEvents.map(record => {
      // Per-user overall totals
      const userProgress: { userId: string; userName: string; userColor: string; total: number }[] = []
      let overallTotal = 0

      if (record.startDate && record.endDate) {
        const cur = new Date(record.startDate)
        const end = new Date(record.endDate)
        while (cur <= end) {
          const edk = dateKey(cur)
          const dayEntries = challengeLookup[record.id]?.[edk] || []
          for (const entry of dayEntries) {
            overallTotal += entry.numericValue || 0
            const existing = userProgress.find(u => u.userId === entry.userId)
            if (existing) {
              existing.total += entry.numericValue || 0
            } else {
              const user = users.find(u => u.id === entry.userId)
              userProgress.push({
                userId: entry.userId,
                userName: user?.name || entry.userId,
                userColor: user?.color || '#94a3b8',
                total: entry.numericValue || 0,
              })
            }
          }
          cur.setDate(cur.getDate() + 1)
        }
      }

      const target = record.targetValue || 0

      return { record, overallTotal, target, userProgress }
    })
  }, [allActiveEvents, challengeLookup, users])

  // Sort event cards by priority
  const sortedEventCards = useMemo(() => {
    if (cardPriority.length === 0) return eventCards
    return [...eventCards].sort((a, b) => {
      const ai = cardPriority.indexOf(a.record.id)
      const bi = cardPriority.indexOf(b.record.id)
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi)
    })
  }, [eventCards, cardPriority])

  // Card priority management
  const moveCardUp = useCallback((recordId: string) => {
    setCardPriority(prev => {
      const current = prev.length > 0 ? prev : eventCards.map(c => c.record.id)
      const idx = current.indexOf(recordId)
      if (idx <= 0) return current
      const next = [...current]
      ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
      saveCardPriority(next)
      return next
    })
  }, [eventCards])

  const moveCardDown = useCallback((recordId: string) => {
    setCardPriority(prev => {
      const current = prev.length > 0 ? prev : eventCards.map(c => c.record.id)
      const idx = current.indexOf(recordId)
      if (idx === -1 || idx >= current.length - 1) return current
      const next = [...current]
      ;[next[idx], next[idx + 1]] = [next[idx + 1], next[idx]]
      saveCardPriority(next)
      return next
    })
  }, [eventCards])

  // Toggle card selection (single-select by default, multi with Ctrl/Shift or overlap click)
  const toggleCardSelection = useCallback((recordId: string, ctrlOrShift?: boolean) => {
    // If Ctrl/Shift held, add to selection (multi-select mode)
    if (ctrlOrShift) {
      if (selectedCardIds.includes(recordId)) {
        setSelectedSidebarCards(selectedCardIds.filter(id => id !== recordId))
      } else {
        setSelectedSidebarCards([...selectedCardIds, recordId])
      }
      return
    }
    
    // Default: single-select (replace selection)
    if (selectedCardIds.includes(recordId) && selectedCardIds.length === 1) {
      setSelectedSidebarCards([]) // Toggle off if already selected
    } else {
      setSelectedSidebarCards([recordId])
    }
  }, [selectedCardIds, setSelectedSidebarCards])

  // Auto-select overlapping group (called from filter panel overlap click)
  const selectOverlappingGroup = useCallback((recordId: string) => {
    const group = getOverlappingGroup(recordId)
    if (group.length > 1) {
      setSelectedSidebarCards(group)
    } else {
      setSelectedSidebarCards([recordId])
    }
  }, [getOverlappingGroup, setSelectedSidebarCards])

  // Expand/collapse categories
  const toggleExpand = (cat: string) => {
    setExpandedCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    )
  }

  // Holiday info for today
  const todayHoliday = thaiHolidays[dateKey(selectedDate)]
  const selectedDateKey = dateKey(selectedDate)
  const activeDaysOff = personalDaysOff.filter(dayOff => dayOff.startDate <= selectedDateKey && dayOff.endDate >= selectedDateKey)
  const dayNotesAndAppointments = dayRecords.filter(record =>
    record.category === 'note' || record.recordSubType === 'appointment' || record.recordSubType === 'reminder'
  )

  const toggleSidebarCategoryFilter = (category: string) => {
    const current = selectedFilters.selectedCategories
    setSelectedFilters({
      selectedCategories: current.includes(category) ? current.filter(item => item !== category) : [...current, category]
    })
  }

  const addPersonalDayOff = (event: React.FormEvent) => {
    event.preventDefault()
    const name = dayOffName.trim()
    if (!name || !dayOffStart || !dayOffEnd || dayOffStart > dayOffEnd) return
    const next = [...personalDaysOff, { id: `day-off-${Date.now()}`, name, startDate: dayOffStart, endDate: dayOffEnd }]
    setPersonalDaysOff(next)
    localStorage.setItem(PERSONAL_DAYS_OFF_KEY, JSON.stringify(next))
    setDayOffName('')
    setShowDayOffForm(false)
  }

  const removePersonalDayOff = (id: string) => {
    const next = personalDaysOff.filter(dayOff => dayOff.id !== id)
    setPersonalDaysOff(next)
    localStorage.setItem(PERSONAL_DAYS_OFF_KEY, JSON.stringify(next))
  }

  // Format clock
  const clockStr = now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  const dateStr = now.toLocaleDateString('th-TH', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  // ─── Collapsed (icon-only) mode ───
  if (isEventSidebarCollapsed) {
    return (
      <aside className="w-[48px] h-full flex flex-col shrink-0 items-center py-2 gap-2" style={{ background: 'transparent' }}>
        <button
          onClick={toggleEventSidebar}
          className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-all"
          title="ขยาย sidebar"
        >
          <PanelLeftOpen size={16} />
        </button>

        <div className="w-8 h-px bg-surface-700 my-1" />

        {/* App Logo */}
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white text-[10px] font-bold shadow-lg">
          M
        </div>

        {/* Category icons with counts */}
        {Object.entries(groupedByCategory).map(([cat, items]) => {
          const config = categoryConfig[cat]
          if (!config || items.length === 0) return null
          return (
            <button
              key={cat}
              onClick={() => { toggleEventSidebar(); toggleExpand(cat) }}
              className="relative p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-all group"
              title={`${config.label} (${items.length})`}
            >
              {config.icon}
              <span
                className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] rounded-full text-[9px] font-bold flex items-center justify-center"
                style={{ backgroundColor: config.color, color: '#fff' }}
              >
                {items.length}
              </span>
            </button>
          )
        })}

        {/* Holiday icon */}
        {todayHoliday && (
          <button
            onClick={toggleEventSidebar}
            className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-all"
            title={todayHoliday}
          >
            <span className="text-lg">🎉</span>
          </button>
        )}

        <div className="flex-1" />

        {/* Event progress badge */}
        {sortedEventCards.length > 0 && (
          <button
            onClick={toggleEventSidebar}
            className="p-2 rounded-lg hover:bg-surface-700 transition-all group"
            title={`${sortedEventCards[0].record.title} — ${sortedEventCards[0].overallTotal}/${sortedEventCards[0].target}`}
          >
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
              style={{ backgroundColor: sortedEventCards[0].record.color || '#6c5ce7' }}
            >
              {sortedEventCards[0].target > 0
                ? `${Math.min(100, Math.round((sortedEventCards[0].overallTotal / sortedEventCards[0].target) * 100))}%`
                : '📅'}
            </div>
          </button>
        )}
      </aside>
    )
  }

  // ─── Expanded mode ───
  return (
    <aside className="w-[280px] h-full flex flex-col shrink-0 overflow-hidden transition-all" style={{ background: 'transparent' }}>
      {/* Header: App name/logo + clock */}
      <div className="p-3 border-b border-surface-700/50">
        <div className="flex items-center gap-2 mb-1.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white text-sm font-bold shadow-lg">
            M
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-white truncate">MyDesk</div>
            <div className="text-[10px] text-surface-500 truncate">Personal Organizer</div>
          </div>
          <button
            onClick={toggleEventSidebar}
            className="p-1 rounded hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"
            title="ย่อ sidebar"
          >
            <PanelLeftClose size={14} />
          </button>
        </div>

        {/* Live Clock */}
        <div className="flex items-center gap-2 px-2 py-1.5 bg-surface-800/60 rounded-lg">
          <Clock size={12} className="text-primary-400 shrink-0" />
          <span className="text-sm font-mono font-medium text-white tracking-wider">{clockStr}</span>
          <span className="text-[10px] text-surface-500 truncate">{dateStr}</span>
        </div>
      </div>

      {/* Date + record count + filter toggle */}
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-white">
            {selectedDate.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}
          </span>
          <span className="text-[10px] text-surface-500">{dayRecords.length} รายการ</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowFilter(!showFilter)}
            className="p-1 rounded hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"
            title="ค้นหา"
          >
            <Search size={14} />
          </button>
          <button
            onClick={toggleFilterPanel}
            className={`p-1 rounded hover:bg-surface-700 transition-colors ${
              isFilterOpen ? 'text-primary-400' : 'text-surface-400 hover:text-white'
            }`}
            title="ตัวกรอง"
          >
            <Filter size={14} />
          </button>
        </div>
      </div>

      {/* Local calendar controls: keep the main content area clear */}
      <div className="px-3 pb-2 flex items-center gap-2">
        <button
          onClick={() => openRecordForm()}
          className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-500 text-white text-xs font-medium transition-colors"
          title="สร้างรายการใหม่"
        >
          <Plus size={14} /> สร้างรายการ
        </button>
        {activePage === 'calendar' && (
          <div className="flex items-center gap-0.5 p-0.5 bg-surface-800 rounded-lg" aria-label="มุมมองปฏิทิน">
            <button onClick={() => setCalendarView('month')} className={`p-1.5 rounded-md ${calendarView === 'month' ? 'bg-secondary-600/30 text-secondary-400' : 'text-surface-500 hover:text-white'}`} title="มุมมองเดือน"><Grid3x3 size={14} /></button>
            <button onClick={() => setCalendarView('week')} className={`p-1.5 rounded-md ${calendarView === 'week' ? 'bg-secondary-600/30 text-secondary-400' : 'text-surface-500 hover:text-white'}`} title="มุมมองสัปดาห์"><List size={14} /></button>
            <button onClick={() => setCalendarView('day')} className={`p-1.5 rounded-md ${calendarView === 'day' ? 'bg-secondary-600/30 text-secondary-400' : 'text-surface-500 hover:text-white'}`} title="มุมมองวัน"><FileText size={14} /></button>
          </div>
        )}
      </div>

      {/* Search bar (toggleable) */}
      {showFilter && (
        <div className="px-3 pb-2 space-y-2">
          <div className="relative">
            <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-surface-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหารายการ..."
              className="w-full bg-surface-700 border border-surface-600 rounded-lg pl-7 pr-2 py-1 text-xs text-white placeholder-surface-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>
          {/* User filters */}
          <div className="flex gap-1">
            {users.map(u => (
              <button
                key={u.id}
                onClick={() => {
                  const current = selectedFilters.selectedUsers
                  setSelectedFilters({
                    selectedUsers: current.includes(u.id) ? current.filter(id => id !== u.id) : [...current, u.id]
                  })
                }}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] transition-all ${
                  selectedFilters.selectedUsers.includes(u.id)
                    ? 'text-white ring-1'
                    : 'bg-surface-700 text-surface-400 hover:text-white'
                }`}
                style={selectedFilters.selectedUsers.includes(u.id) ? { backgroundColor: u.color + '30', color: u.color } : undefined}
              >
                {u.avatar} {u.name}
              </button>
            ))}
          </div>
          {activePage === 'finance' && (
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'income', label: 'รายรับ', icon: <TrendingUp size={11} /> },
                { id: 'expense', label: 'รายจ่าย', icon: <TrendingDown size={11} /> },
                { id: 'transfer', label: 'โอนเงิน', icon: <ArrowRightLeft size={11} /> },
                { id: 'savings', label: 'เงินออม', icon: <Wallet size={11} /> },
              ].map(type => {
                const active = selectedFilters.selectedFinanceTypes.includes(type.id as 'income' | 'expense' | 'transfer' | 'savings')
                return (
                  <button key={type.id} onClick={() => setSelectedFilters({ selectedFinanceTypes: active ? selectedFilters.selectedFinanceTypes.filter(item => item !== type.id) : [...selectedFilters.selectedFinanceTypes, type.id as 'income' | 'expense' | 'transfer' | 'savings'] })} className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] ${active ? 'bg-primary-600/30 text-primary-400 ring-1 ring-primary-500/50' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
                    {type.icon} {type.label}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-auto p-2 space-y-2">
        {/* Active information for the selected calendar date */}
        <div className="p-2 bg-surface-800/60 border border-surface-700/60 rounded-xl space-y-2">
          <div className="flex items-center gap-1.5 text-[10px] text-surface-400 font-medium uppercase tracking-wider">
            <Calendar size={12} /> ข้อมูลของวันนี้
          </div>

          <div className="flex flex-wrap gap-1">
            {users.map(person => (
              <button
                key={person.id}
                onClick={() => setSelectedFilters({ selectedUsers: selectedFilters.selectedUsers.includes(person.id) ? selectedFilters.selectedUsers.filter(id => id !== person.id) : [...selectedFilters.selectedUsers, person.id] })}
                className={`flex items-center gap-1 px-1.5 py-1 rounded-md text-[10px] ${selectedFilters.selectedUsers.includes(person.id) ? 'ring-1 ring-primary-400 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'}`}
                style={selectedFilters.selectedUsers.includes(person.id) ? { backgroundColor: person.color + '30' } : undefined}
                title={`กรองรายการของ ${person.name}`}
              >
                <UserRound size={11} /> {person.avatar} {person.name}
              </button>
            ))}
          </div>

          {dayNotesAndAppointments.length > 0 && (
            <div className="space-y-1 border-t border-surface-700 pt-2">
              <div className="text-[10px] text-surface-500">โน้ต / นัดหมาย</div>
              {dayNotesAndAppointments.slice(0, 4).map(record => (
                <button key={record.id} onClick={() => toggleSidebarCategoryFilter(record.category)} className="w-full flex items-center gap-2 text-left px-1.5 py-1 rounded hover:bg-surface-700 text-xs text-surface-300">
                  <span>{record.recordSubType === 'appointment' ? '📅' : '📝'}</span>
                  <span className="truncate">{record.title}</span>
                </button>
              ))}
            </div>
          )}

          {activeDaysOff.length > 0 && (
            <div className="border-t border-surface-700 pt-2 space-y-1">
              {activeDaysOff.map(dayOff => (
                <div key={dayOff.id} className="flex items-center gap-1.5 text-xs text-amber-300">
                  <Briefcase size={12} /> <span className="truncate">หยุดงาน: {dayOff.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Holiday card */}
        {todayHoliday && (
          <button onClick={() => setSelectedFilters({ showHolidayOverlaps: !selectedFilters.showHolidayOverlaps })} className={`w-full text-left p-2 border rounded-xl ${selectedFilters.showHolidayOverlaps ? 'bg-warning/20 border-warning/40' : 'bg-warning/10 border-warning/20'}`}>
            <div className="flex items-center gap-2 text-xs">
              <Cake size={14} className="text-warning" />
              <span className="text-warning font-medium">{todayHoliday}</span>
            </div>
          </button>
        )}

        {/* Event cards with progress + reorder + multi-select */}
        {sortedEventCards.length > 0 && (
          <div>
            <button
              onClick={() => toggleExpand('event')}
              className="flex items-center gap-1.5 w-full text-left mb-1.5 group"
            >
              <span className="text-[10px] text-surface-500 font-medium uppercase tracking-wider">
                📅 เหตุการณ์ ({sortedEventCards.length})
              </span>
              <div className="flex-1 h-px bg-surface-700 group-hover:bg-surface-600" />
              {expandedCategories.includes('event') ? <ChevronUp size={10} className="text-surface-500" /> : <ChevronDown size={10} className="text-surface-500" />}
            </button>
            {expandedCategories.includes('event') && (
              <div className="space-y-1.5">
                {sortedEventCards.map(({ record, overallTotal, target, userProgress }, idx) => {
                  const isSelected = selectedCardIds.includes(record.id)
                  return (
                    <div
                      key={record.id}
                      className={`w-full text-left p-2 rounded-xl transition-all group relative ${
                        isSelected
                          ? 'bg-primary-600/20 ring-1 ring-primary-500/50'
                          : 'bg-surface-800/80 hover:bg-surface-700/50'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {/* Event content */}
                        <button
                          onClick={(e) => {
                            toggleCardSelection(record.id, e.ctrlKey || e.metaKey || e.shiftKey)
                            setSelectedDate(new Date(record.startDate || Date.now()))
                          }}
                          className="flex-1 min-w-0"
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-1 h-5 rounded-full flex-shrink-0" style={{ backgroundColor: record.color || '#6c5ce7' }} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm">{record.icon || '📅'}</span>
                                <span className="text-xs font-medium text-white truncate">{record.title}</span>
                                {overlappingIds.has(record.id) && (
                                  <span className="px-1 py-0.5 text-[8px] bg-warning/20 text-warning rounded-full font-medium" title="ทับซ้อนกับอีเว้นต์อื่น">
                                    ทับซ้อน
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-surface-500">
                                {record.startDate && record.endDate && (
                                  <>{format(parseISO(record.startDate), 'd MMM', { locale: th })} – {format(parseISO(record.endDate), 'd MMM', { locale: th })}</>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Overall progress summary */}
                          {target > 0 && (
                            <div className="mt-1.5">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-1 bg-surface-600 rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all"
                                    style={{
                                      width: `${Math.min(100, (overallTotal / target) * 100)}%`,
                                      backgroundColor: record.color || '#6c5ce7'
                                    }}
                                  />
                                </div>
                                <span className="text-[10px] text-surface-400 shrink-0">
                                  {overallTotal.toLocaleString()}/{target.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          )}
                        </button>                          {/* Reorder buttons + overlap info */}
                          <div className="flex flex-col gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            {overlappingIds.has(record.id) && (
                              <div className="text-[9px] text-warning text-center" title="คลิกเพื่อเลือกทุกรายการทับซ้อน">
                                {getOverlappingGroup(record.id).length}@
                              </div>
                            )}
                            <button
                              onClick={(e) => { e.stopPropagation(); moveCardUp(record.id) }}
                              className="p-0.5 rounded hover:bg-surface-600 text-surface-500 hover:text-white transition-colors"
                              title="เลื่อนขึ้น"
                            >
                              <ArrowUp size={10} />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); moveCardDown(record.id) }}
                              className="p-0.5 rounded hover:bg-surface-600 text-surface-500 hover:text-white transition-colors"
                              title="เลื่อนลง"
                            >
                              <ArrowDown size={10} />
                            </button>
                          </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Task cards */}
        {groupedByCategory.task && groupedByCategory.task.length > 0 && (
          <div>
            <button
              onClick={() => toggleExpand('task')}
              className="flex items-center gap-1.5 w-full text-left mb-1.5 group"
            >
              <span className="text-[10px] text-surface-500 font-medium uppercase tracking-wider">
                ✅ งาน ({groupedByCategory.task.length})
              </span>
              <div className="flex-1 h-px bg-surface-700 group-hover:bg-surface-600" />
              {expandedCategories.includes('task') ? <ChevronUp size={10} className="text-surface-500" /> : <ChevronDown size={10} className="text-surface-500" />}
            </button>
            {expandedCategories.includes('task') && (
              <div className="space-y-1">
                {groupedByCategory.task.map((record: RecordType) => (
                  <button
                    key={record.id}
                    onClick={() => openRecordForm(record.category, record.id)}
                    className="w-full text-left p-2 rounded-xl transition-all flex items-center gap-2 bg-surface-800/80 hover:bg-surface-700/50"
                  >
                    <div className="w-1 h-5 rounded-full flex-shrink-0" style={{ backgroundColor: record.color || '#00b894' }} />
                    <span className="text-xs text-white truncate">{record.title}</span>
                    {record.startDate && (
                      <span className="text-[10px] text-surface-500 ml-auto shrink-0">
                        {format(parseISO(record.startDate), 'HH:mm')}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Note cards */}
        {groupedByCategory.note && groupedByCategory.note.length > 0 && (
          <div>
            <button
              onClick={() => toggleExpand('note')}
              className="flex items-center gap-1.5 w-full text-left mb-1.5 group"
            >
              <span className="text-[10px] text-surface-500 font-medium uppercase tracking-wider">
                📝 บันทึก ({groupedByCategory.note.length})
              </span>
              <div className="flex-1 h-px bg-surface-700 group-hover:bg-surface-600" />
              {expandedCategories.includes('note') ? <ChevronUp size={10} className="text-surface-500" /> : <ChevronDown size={10} className="text-surface-500" />}
            </button>
            {expandedCategories.includes('note') && (
              <div className="space-y-1">
                {groupedByCategory.note.map((record: RecordType) => (
                  <button
                    key={record.id}
                    onClick={() => openRecordForm(record.category, record.id)}
                    className="w-full text-left p-2 rounded-xl transition-all flex items-center gap-2 bg-surface-800/80 hover:bg-surface-700/50"
                  >
                    <div className="w-1 h-5 rounded-full flex-shrink-0" style={{ backgroundColor: record.color || '#74b9ff' }} />
                    <div className="flex-1 min-w-0">
                      <span className="text-xs text-white truncate block">{record.title}</span>
                      {record.content && <span className="text-[10px] text-surface-500 truncate block">{record.content}</span>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Finance cards */}
        {groupedByCategory.finance && groupedByCategory.finance.length > 0 && (
          <div>
            <button
              onClick={() => toggleExpand('finance')}
              className="flex items-center gap-1.5 w-full text-left mb-1.5 group"
            >
              <span className="text-[10px] text-surface-500 font-medium uppercase tracking-wider">
                💰 การเงิน ({groupedByCategory.finance.length})
              </span>
              <div className="flex-1 h-px bg-surface-700 group-hover:bg-surface-600" />
              {expandedCategories.includes('finance') ? <ChevronUp size={10} className="text-surface-500" /> : <ChevronDown size={10} className="text-surface-500" />}
            </button>
            {expandedCategories.includes('finance') && (
              <div className="space-y-1">
                {groupedByCategory.finance.map((record: RecordType) => (
                  <button
                    key={record.id}
                    onClick={() => openRecordForm(record.category, record.id)}
                    className="w-full text-left p-2 rounded-xl transition-all flex items-center gap-2 bg-surface-800/80 hover:bg-surface-700/50"
                  >
                    <div className="w-1 h-5 rounded-full flex-shrink-0" style={{ backgroundColor: record.color || '#fdcb6e' }} />
                    <span className="text-xs text-white truncate">{record.title}</span>
                    {record.amount !== undefined && (
                      <span className="text-[10px] text-surface-400 ml-auto shrink-0">
                        {record.amount.toLocaleString()} ฿
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Reminder cards */}
        {groupedByCategory.reminder && groupedByCategory.reminder.length > 0 && (
          <div>
            <button
              onClick={() => toggleExpand('reminder')}
              className="flex items-center gap-1.5 w-full text-left mb-1.5 group"
            >
              <span className="text-[10px] text-surface-500 font-medium uppercase tracking-wider">
                🔔 แจ้งเตือน ({groupedByCategory.reminder.length})
              </span>
              <div className="flex-1 h-px bg-surface-700 group-hover:bg-surface-600" />
              {expandedCategories.includes('reminder') ? <ChevronUp size={10} className="text-surface-500" /> : <ChevronDown size={10} className="text-surface-500" />}
            </button>
            {expandedCategories.includes('reminder') && (
              <div className="space-y-1">
                {groupedByCategory.reminder.map((record: RecordType) => (
                  <button
                    key={record.id}
                    onClick={() => openRecordForm(record.category, record.id)}
                    className="w-full text-left p-2 rounded-xl transition-all flex items-center gap-2 bg-surface-800/80 hover:bg-surface-700/50"
                  >
                    <div className="w-1 h-5 rounded-full flex-shrink-0" style={{ backgroundColor: record.color || '#fd79a8' }} />
                    <span className="text-xs text-white truncate">{record.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Event History (completed events) */}
        {completedEvents.length > 0 && (
          <div>
            <button
              onClick={() => toggleExpand('history')}
              className="flex items-center gap-1.5 w-full text-left mb-1.5 group"
            >
              <span className="text-[10px] text-surface-500 font-medium uppercase tracking-wider">
                🏆 ประวัติ ({completedEvents.length})
              </span>
              <div className="flex-1 h-px bg-surface-700 group-hover:bg-surface-600" />
              {expandedCategories.includes('history') ? <ChevronUp size={10} className="text-surface-500" /> : <ChevronDown size={10} className="text-surface-500" />}
            </button>
            {expandedCategories.includes('history') && (
              <div className="space-y-1">
                {completedEvents.map((record: RecordType) => (
                  <div
                    key={record.id}
                    className="w-full p-2 rounded-xl bg-surface-800/50 border border-success/20 opacity-70"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-1 h-5 rounded-full flex-shrink-0" style={{ backgroundColor: record.color || '#6c5ce7' }} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm">{record.icon || '📅'}</span>
                          <span className="text-xs font-medium text-surface-300 truncate line-through">{record.title}</span>
                          <span className="text-[9px] bg-success/20 text-success px-1 py-0.5 rounded-full">สำเร็จ</span>
                        </div>
                        {record.completedAt && (
                          <div className="text-[10px] text-surface-500">
                            เสร็จเมื่อ {new Date(record.completedAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Personal days off */}
        <div className="p-2 bg-surface-800/50 border border-surface-700/60 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-surface-500 font-medium uppercase tracking-wider">วันหยุดส่วนตัว</span>
            <button onClick={() => setShowDayOffForm(!showDayOffForm)} className="p-1 rounded hover:bg-surface-700 text-primary-400" title="กำหนดวันหยุดส่วนตัว"><PlusCircle size={14} /></button>
          </div>
          {showDayOffForm && (
            <form onSubmit={addPersonalDayOff} className="space-y-1.5">
              <input value={dayOffName} onChange={event => setDayOffName(event.target.value)} placeholder="ชื่อวันหยุด เช่น ลาพักร้อน" className="w-full input text-xs" />
              <div className="grid grid-cols-2 gap-1.5">
                <input type="date" value={dayOffStart} onChange={event => setDayOffStart(event.target.value)} className="input text-[10px]" aria-label="วันเริ่มหยุด" />
                <input type="date" value={dayOffEnd} onChange={event => setDayOffEnd(event.target.value)} className="input text-[10px]" aria-label="วันสิ้นสุดหยุด" />
              </div>
              <button type="submit" className="w-full px-2 py-1 rounded bg-primary-600 hover:bg-primary-500 text-white text-[10px]">บันทึกช่วงวันหยุด</button>
            </form>
          )}
          {personalDaysOff.slice(-3).map(dayOff => (
            <div key={dayOff.id} className="flex items-center gap-1 text-[10px] text-surface-400">
              <span className="truncate flex-1">{dayOff.name} ({dayOff.startDate} - {dayOff.endDate})</span>
              <button onClick={() => removePersonalDayOff(dayOff.id)} className="text-surface-500 hover:text-danger" title="ลบวันหยุด">×</button>
            </div>
          ))}
        </div>

        {/* Empty state */}
        {dayRecords.length === 0 && !todayHoliday && completedEvents.length === 0 && (
          <div className="text-center py-8 text-surface-500 text-xs">
            <Calendar size={24} className="mx-auto mb-2 opacity-50" />
            <p>ไม่มีรายการวันนี้</p>
            <button
              onClick={() => openRecordForm('event')}
              className="mt-2 text-primary-400 hover:text-primary-300 text-xs"
            >
              + สร้างรายการ
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
