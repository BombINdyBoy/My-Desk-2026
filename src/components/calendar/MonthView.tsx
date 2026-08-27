import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Plus, X, Calendar, Wallet, FileText, Bell, Target, ChevronDown, Palette } from 'lucide-react'
import { 
  getCalendarDays, isCurrentMonth, isSameDayCheck, isSameDay,
  formatDateShort, getWeekDaysThai, recordOverlapsDate, formatTime,
  parseISO, addDays, dateKey
} from '../../core/utils/date'
import { useRecordStore } from '../../core/store/recordStore'
import { useUIStore } from '../../core/store/uiStore'
import { Record as RecordType } from '../../core/types/record'
import { ActionChoiceModal, ActionChoice } from '../common/ActionChoiceModal'
import { EmptyDateModal } from '../common/EmptyDateModal'
import { DaySummaryPanel } from './DaySummaryPanel'
import { GoalProgressPanel } from './GoalProgressPanel'
import { LeaveRequestModal } from './LeaveRequestModal'
import { useAuthStore } from '../../core/store/authStore'
import { recordIsActiveOnDate, recordVisibleTo } from '../../core/utils/recordFilters'
import { filterRecords } from '../../core/utils/recordFilters'
import { useChallengeStore } from '../../core/store/challengeStore'
import { useUserStore } from '../../core/store/userStore'

/* ── color palette for legend cycling ── */
const EVENT_COLORS = [
  '#6c5ce7', '#a29bfe', '#0984e3', '#00cec9', '#00b894',
  '#fdcb6e', '#e17055', '#d63031', '#fd79a8', '#e84393',
  '#2d3436', '#636e72', '#b2bec3', '#74b9ff', '#55efc4',
]

/* ── Thai holidays (พ.ศ. 2569) ── */
const THAI_HOLIDAYS = [
  { date: '2026-01-01', name: 'วันขึ้นปีใหม่' },
  { date: '2026-01-13', name: 'วันเด็กแห่งชาติ' },
  { date: '2026-02-16', name: 'วันมาฆบูชา' },
  { date: '2026-04-06', name: 'วันจักรี' },
  { date: '2026-04-13', name: 'วันสงกรานต์' },
  { date: '2026-04-14', name: 'วันสงกรานต์' },
  { date: '2026-04-15', name: 'วันสงกรานต์' },
  { date: '2026-05-01', name: 'วันแรงงานแห่งชาติ' },
  { date: '2026-05-04', name: 'วันฉัตรมงคล' },
  { date: '2026-05-11', name: 'วันวิสาขบูชา' },
  { date: '2026-06-03', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระราชินี' },
  { date: '2026-07-10', name: 'วันอาสาฬหบูชา' },
  { date: '2026-07-11', name: 'วันเข้าพรรษา' },
  { date: '2026-07-28', name: 'วันเฉลิมพระชนมพรรษา' },
  { date: '2026-08-12', name: 'วันแม่แห่งชาติ' },
  { date: '2026-10-13', name: 'วันคล้ายวันสวรรคต' },
  { date: '2026-10-23', name: 'วันปิยมหาราช' },
  { date: '2026-10-25', name: 'วัน绹งชาติ' },
  { date: '2026-12-05', name: 'วันพ่อแห่งชาติ' },
  { date: '2026-12-10', name: 'วันรัฐธรรมนูญ' },
]

/* ───── helpers ───── */

function isDateInRange(date: Date, start: Date, end: Date): boolean {
  const d = date.getTime(), s = start.getTime(), e = end.getTime()
  return d >= Math.min(s, e) && d <= Math.max(s, e)
}

function isDateInArray(date: Date, dates: Date[]): boolean {
  return dates.some(d => isSameDayCheck(d, date))
}

function addDateToArray(date: Date, dates: Date[]): Date[] {
  if (isDateInArray(date, dates)) return dates
  return [...dates, date]
}

function removeDateFromArray(date: Date, dates: Date[]): Date[] {
  return dates.filter(d => !isSameDayCheck(d, date))
}

function getDateRange(start: Date, end: Date): Date[] {
  const dates: Date[] = []
  const s = start < end ? start : end
  const e = start < end ? end : start
  const current = new Date(s)
  while (current <= e) {
    dates.push(new Date(current))
    current.setDate(current.getDate() + 1)
  }
  return dates
}

/* ───── spanning bars ───── */

interface EventBar {
  event: RecordType
  weekIndex: number
  startCol: number
  endCol: number
  lane: number
}

function calculateEventBars(events: RecordType[], calendarDays: Date[]): EventBar[] {
  const bars: EventBar[] = []
  const weeks: Date[][] = []
  for (let i = 0; i < calendarDays.length; i += 7) {
    weeks.push(calendarDays.slice(i, i + 7))
  }

  weeks.forEach((week, weekIndex) => {
    const segments: Array<{ event: RecordType; startCol: number; endCol: number }> = []
    events.forEach(event => {
      const activeIndexes = week
        .map((day, index) => recordIsActiveOnDate(event, day) ? index : -1)
        .filter(index => index >= 0)
      if (activeIndexes.length === 0) return
      let segmentStart = activeIndexes[0]
      let previous = activeIndexes[0]
      for (const index of [...activeIndexes.slice(1), -1]) {
        if (index !== previous + 1) {
          segments.push({ event, startCol: segmentStart, endCol: previous })
          segmentStart = index
        }
        previous = index
      }
    })
    segments.sort((a, b) => a.startCol - b.startCol || (b.endCol - b.startCol) - (a.endCol - a.startCol))

    const lanes: { end: number }[] = []

    segments.forEach(({ event, startCol, endCol }) => {
      let lane = 0
      while (lane < lanes.length && lanes[lane].end >= startCol) lane++
      if (lane === lanes.length) lanes.push({ end: endCol })
      else lanes[lane].end = endCol

      bars.push({ event, weekIndex, startCol, endCol, lane })
    })
  })
  return bars
}

/* ───── color tinting ───── */

interface DayEventPosition {
  event: RecordType
  position: 'single' | 'start' | 'middle' | 'end'
  color: string
}

function getMultiDayPositions(events: RecordType[], date: Date): DayEventPosition[] {
  const results: DayEventPosition[] = []
  for (const e of events) {
    if (!e.startDate || !e.endDate) continue
    if (!recordIsActiveOnDate(e, date) || !recordOverlapsDate(e, date)) continue
    const color = e.color || '#6c5ce7'
    const start = new Date(e.startDate)
    const end = new Date(e.endDate)
    const dayTime = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const startTime = new Date(start.getFullYear(), start.getMonth(), start.getDate())
    const endTime = new Date(end.getFullYear(), end.getMonth(), end.getDate())

    const isStart = dayTime.getTime() === startTime.getTime()
    const isEnd = dayTime.getTime() === endTime.getTime()
    const position = isStart && isEnd ? 'single' : isStart ? 'start' : isEnd ? 'end' : 'middle'
    results.push({ event: e, position, color })
  }
  return results
}

function getDayTints(events: RecordType[], date: Date): string[] {
  return getMultiDayPositions(events, date).map(p => p.color)
}

function getActiveDatesForCalendar(record: RecordType): Date[] {
  if (!record.startDate || !record.endDate) return []
  const dates: Date[] = []
  const current = new Date(record.startDate)
  const end = new Date(record.endDate)
  while (current <= end) {
    if (recordIsActiveOnDate(record, current)) dates.push(new Date(current))
    current.setDate(current.getDate() + 1)
  }
  return dates
}

/* ───── legend with color picker ───── */

function CalendarLegend({ events, visibleDates, onColorChange }: {
  events: RecordType[]
  visibleDates: Date[]
  onColorChange: (eventId: string, color: string) => void
}) {
  const [colorPickerEventId, setColorPickerEventId] = useState<string | null>(null)
  const pickerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!colorPickerEventId) return
    const h = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setColorPickerEventId(null)
      }
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [colorPickerEventId])

  if (visibleDates.length === 0) return null
  const first = visibleDates[0]
  const last = visibleDates[visibleDates.length - 1]

  const visible = events.filter(e => {
    if (!e.startDate || !e.endDate) return false
    return getActiveDatesForCalendar(e).some(date => date >= first && date <= last)
  })
  if (visible.length === 0) return null

  return (
    <div className="mt-3 px-4 py-3 bg-surface-800/80 border border-surface-700 rounded-xl">
      <div className="flex flex-wrap gap-x-5 gap-y-2 items-center">
        {visible.map(event => (
          <div key={event.id} className="relative">
            <button
              onClick={() => setColorPickerEventId(colorPickerEventId === event.id ? null : event.id)}
              className="flex items-center gap-2 text-sm hover:bg-surface-700/60 px-2 py-1 rounded-lg transition-colors group"
            >
              <div
                className="w-4 h-4 rounded-full flex-shrink-0 ring-2 ring-white/20 group-hover:ring-white/50 transition-all"
                style={{ backgroundColor: event.color || '#6c5ce7' }}
              />
              <span className="text-surface-300">
                {event.icon || '📅'} {event.title}
              </span>
              <Palette size={12} className="text-surface-500 opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="text-surface-500 text-xs hidden sm:inline">
                {formatDateShort(new Date(event.startDate!))} – {formatDateShort(new Date(event.endDate!))}
              </span>
            </button>

            {/* Color picker dropdown */}
            {colorPickerEventId === event.id && (
              <div ref={pickerRef} className="absolute bottom-full left-0 mb-2 p-2 bg-surface-900 border border-surface-600 rounded-xl shadow-2xl z-50 flex flex-wrap gap-1.5 w-52">
                <div className="text-[10px] text-surface-400 w-full mb-1 px-1">เลือกสี:</div>
                {EVENT_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => { onColorChange(event.id, c); setColorPickerEventId(null) }}
                    className={`w-7 h-7 rounded-full transition-all hover:scale-110 ${
                      (event.color || '#6c5ce7') === c ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-900' : 'hover:ring-1 hover:ring-white/30'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ═══════════════ main component ═══════════════ */

export function MonthView() {
  const { selectedDate, setSelectedDate, openRecordForm, openChallengeEntry, weekStartDay, setSelectedDateRange, setSelectedCalendarDates, selectedFilters, selectedSidebarCards } = useUIStore()
  const { records, updateRecord } = useRecordStore()
  const { deleteRecord } = useRecordStore()
  const { user } = useAuthStore()
  const { entries: challengeEntries } = useChallengeStore()
  const { users: allUsers } = useUserStore()

  const [selectedDayRecords, setSelectedDayRecords] = useState<RecordType[] | null>(null)
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)

  // Action choice modal state
  const [actionModalOpen, setActionModalOpen] = useState(false)
  const [actionModalDate, setActionModalDate] = useState<Date | null>(null)
  const [actionModalEvents, setActionModalEvents] = useState<RecordType[]>([])
  
  // Empty date modal state
  const [emptyDateModalOpen, setEmptyDateModalOpen] = useState(false)
  const [emptyDateModalDate, setEmptyDateModalDate] = useState<Date | null>(null)

  // Day Summary Panel state (for empty days)
  const [daySummaryOpen, setDaySummaryOpen] = useState(false)
  const [daySummaryDate, setDaySummaryDate] = useState<Date | null>(null)

  // Goal Progress Panel state (for days with goals)
  const [goalProgressOpen, setGoalProgressOpen] = useState(false)
  const [goalProgressDate, setGoalProgressDate] = useState<Date | null>(null)
  const [goalProgressRecord, setGoalProgressRecord] = useState<RecordType | null>(null)

  // Multi-select
  const [selectedDates, setSelectedDates] = useState<Date[]>([])
  const [lastClickedDate, setLastClickedDate] = useState<Date | null>(null)
  const [leaveRequestDates, setLeaveRequestDates] = useState<Date[] | null>(null)

  // Drag (date range selection)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStartDate, setDragStartDate] = useState<Date | null>(null)
  const [dragEndDate, setDragEndDate] = useState<Date | null>(null)

  // Drag-and-drop reschedule
  const [rescheduleDrag, setRescheduleDrag] = useState<{
    eventId: string
    eventTitle: string
    eventColor: string
    eventIcon?: string
    originalStartDate: string
    originalEndDate: string
    offsetDays: number
  } | null>(null)

  // Horizontal scroll state per day cell
  const [dayScrollOffsets, setDayScrollOffsets] = useState<Record<string, number>>({})

  const isDraggingRef = useRef(false)
  const dragStartRef = useRef<Date | null>(null)
  const dragEndRef = useRef<Date | null>(null)
  const hasDraggedRef = useRef(false)
  const isShiftRef = useRef(false)
  const isCtrlRef = useRef(false)
  const rescheduleRef = useRef<typeof rescheduleDrag>(null)

  const calendarDays = useMemo(() => getCalendarDays(selectedDate, weekStartDay), [selectedDate, weekStartDay])
  const today = new Date()
  const currentProfileId = user?.profileId || 'user1'

  // ── computed: weeks & bars (memoized) ──
  const weeks = useMemo(() => {
    const w: Date[][] = []
    for (let i = 0; i < calendarDays.length; i += 7) w.push(calendarDays.slice(i, i + 7))
    return w
  }, [calendarDays])
  const visibleRecords = useMemo(() => {
    let filtered = filterRecords(records, selectedFilters, currentProfileId)
    // If sidebar cards are selected, filter to only show those records
    if (selectedSidebarCards.length > 0) {
      filtered = filtered.filter(r => selectedSidebarCards.includes(r.id))
    }
    return filtered
  }, [records, selectedFilters, currentProfileId, selectedSidebarCards])
  const eventBars = useMemo(
    () => calculateEventBars(visibleRecords, calendarDays),
    [visibleRecords, calendarDays]
  )

  // ── build a lookup: eventId → date → ChallengeEntry[] ──
  const challengeLookup = useMemo(() => {
    const map: { [eventId: string]: { [date: string]: typeof challengeEntries } } = {}
    for (const entry of challengeEntries) {
      if (!map[entry.eventId]) map[entry.eventId] = {}
      if (!map[entry.eventId][entry.entryDate]) map[entry.eventId][entry.entryDate] = []
      map[entry.eventId][entry.entryDate].push(entry)
    }
    return map
  }, [challengeEntries])

  // ── helpers ──
  const handlePrevMonth = () => { const p = new Date(selectedDate); p.setMonth(p.getMonth() - 1); setSelectedDate(p) }
  const handleNextMonth = () => { const n = new Date(selectedDate); n.setMonth(n.getMonth() + 1); setSelectedDate(n) }
  const handleToday = () => setSelectedDate(new Date())
  const clearSelection = () => { setSelectedDates([]); setLastClickedDate(null) }

  /** Get per-day challenge progress info for a record on a date */
  const getChallengeProgressForDay = useCallback((record: RecordType, date: Date) => {
    if (!record.challengeType || !record.startDate || !record.endDate) return null
    const dk = dateKey(date)
    const entries = challengeLookup[record.id]?.[dk] || []
    if (entries.length === 0) return null

    const target = record.targetValue || 0
    // Per-user totals
    const userTotals: { userId: string; userName: string; total: number }[] = []
    for (const u of allUsers) {
      const userEntries = entries.filter(e => e.userId === u.id)
      const total = userEntries.reduce((sum: number, e: (typeof challengeEntries)[number]) => sum + (e.numericValue || 0), 0)
      if (userEntries.length > 0) {
        userTotals.push({ userId: u.id, userName: u.name, total })
      }
    }

    // Overall total
    const overallTotal = entries.reduce((sum: number, e: (typeof challengeEntries)[number]) => sum + (e.numericValue || 0), 0)

    // Calculate overall progress across the entire event span
    let allEntriesTotal = 0
    const startD = new Date(record.startDate)
    const endD = new Date(record.endDate)
    const curD = new Date(startD)
    while (curD <= endD) {
      const edk = dateKey(curD)
      const dayEntries = challengeLookup[record.id]?.[edk] || []
      allEntriesTotal += dayEntries.reduce((sum: number, e: (typeof challengeEntries)[number]) => sum + (e.numericValue || 0), 0)
      curD.setDate(curD.getDate() + 1)
    }

    return {
      userTotals,
      dayTotal: overallTotal,
      overallTotal: allEntriesTotal,
      target,
      unit: record.challengeUnit || '฿',
    }
  }, [challengeLookup, allUsers])

  /** Handle color change from legend */
  const handleColorChange = useCallback((eventId: string, color: string) => {
    updateRecord(eventId, { color })
  }, [updateRecord])

  // ── scroll event handlers ──
  const handleDayScroll = useCallback((dayKey: string, direction: 'left' | 'right') => {
    setDayScrollOffsets(prev => {
      const current = prev[dayKey] || 0
      const next = direction === 'left' ? Math.max(0, current - 1) : current + 1
      return { ...prev, [dayKey]: next }
    })
  }, [])

  // ── mouse handlers ──
  const handleMouseDown = useCallback((date: Date, e: React.MouseEvent) => {
    if (e.button !== 0) return
    isShiftRef.current = e.shiftKey
    isCtrlRef.current = e.ctrlKey || e.metaKey
    if (e.shiftKey || e.ctrlKey || e.metaKey) return
    isDraggingRef.current = true
    dragStartRef.current = date
    dragEndRef.current = date
    hasDraggedRef.current = false
    setIsDragging(true)
    setDragStartDate(date)
    setDragEndDate(date)
  }, [])

  const handleMouseMove = useCallback((date: Date) => {
    if (!isDraggingRef.current) return
    hasDraggedRef.current = true
    dragEndRef.current = date
    setDragEndDate(date)
  }, [])

  const getRecordsForDay = (date: Date): RecordType[] => visibleRecords.filter(r => recordOverlapsDate(r, date) && recordVisibleTo(r, currentProfileId) && recordIsActiveOnDate(r, date))

  const handleMouseUp = useCallback((date: Date) => {
    const wasShift = isShiftRef.current
    const wasCtrl = isCtrlRef.current
    const wasDragging = hasDraggedRef.current
    const start = dragStartRef.current
    const end = dragEndRef.current || date

    isDraggingRef.current = false; hasDraggedRef.current = false
    dragStartRef.current = null; dragEndRef.current = null
    isShiftRef.current = false; isCtrlRef.current = false
    setIsDragging(false); setDragStartDate(null); setDragEndDate(null)

    if (wasShift && lastClickedDate) {
      const range = getDateRange(lastClickedDate, date)
      setSelectedDates(prev => {
        const merged = [...prev]
        for (const d of range) { if (!isDateInArray(d, merged)) merged.push(d) }
        return merged
      })
      return
    }
    if (wasCtrl) {
      setSelectedDates(prev => isDateInArray(date, prev) ? removeDateFromArray(date, prev) : [...prev, date])
      setLastClickedDate(date)
      return
    }
    if (wasDragging && start) {
      setSelectedDates(getDateRange(start, end))
      setLastClickedDate(end)
      return
    }

    // Normal click - NEW UX FLOW
    const dayRecords = getRecordsForDay(date)
    const dateRecords = visibleRecords.filter(r => recordOverlapsDate(r, date) && recordVisibleTo(r, currentProfileId))
    
    if (dayRecords.length === 0 && dateRecords.length === 0) {
      // Empty date → Show Day Summary Panel (not modal)
      setDaySummaryDate(date)
      setDaySummaryOpen(true)
    } else {
      // Check if there's a goal/event with progress
      const allRecords = dayRecords.length ? dayRecords : dateRecords
      const goalRecord = allRecords.find(r => 
        r.targetValue !== undefined || 
        r.progress !== undefined ||
        r.challengeType !== undefined
      )
      
      if (goalRecord) {
        // Has goal → Show Goal Progress Panel
        setGoalProgressDate(date)
        setGoalProgressRecord(goalRecord)
        setGoalProgressOpen(true)
      } else {
        // Regular event → Show Action Choice Modal
        setSelectedDate(date)
        setActionModalDate(date)
        setActionModalEvents(allRecords)
        setActionModalOpen(true)
      }
    }
  }, [openRecordForm, setSelectedDate, setSelectedDateRange, setSelectedCalendarDates, records, lastClickedDate, currentProfileId])

  // global mouse-up
  useEffect(() => {
    const h = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false; hasDraggedRef.current = false
        dragStartRef.current = null; dragEndRef.current = null
        setIsDragging(false); setDragStartDate(null); setDragEndDate(null)
      }
    }
    window.addEventListener('mouseup', h)
    return () => window.removeEventListener('mouseup', h)
  }, [])

  useEffect(() => { document.body.style.userSelect = isDragging ? 'none' : ''; return () => { document.body.style.userSelect = '' } }, [isDragging])

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') clearSelection() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const handleEventClick = (e: React.MouseEvent, record: RecordType) => { e.stopPropagation(); openRecordForm(record.category, record.id) }

  // ── Drag-and-drop reschedule handlers ──
  const handleEventDragStart = useCallback((e: React.DragEvent, record: RecordType) => {
    e.stopPropagation()
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', record.id)

    const ghost = document.createElement('div')
    ghost.className = 'fixed pointer-events-none opacity-80 px-3 py-1.5 rounded-lg text-white text-sm font-medium shadow-xl z-[9999]'
    ghost.style.backgroundColor = record.color || '#6c5ce7'
    ghost.textContent = `${record.icon || '📅'} ${record.title}`
    document.body.appendChild(ghost)
    e.dataTransfer.setDragImage(ghost, 0, 0)
    requestAnimationFrame(() => ghost.remove())

    setRescheduleDrag({
      eventId: record.id,
      eventTitle: record.title,
      eventColor: record.color || '#6c5ce7',
      eventIcon: record.icon,
      originalStartDate: record.startDate || '',
      originalEndDate: record.endDate || '',
      offsetDays: 0,
    })
    rescheduleRef.current = {
      eventId: record.id,
      eventTitle: record.title,
      eventColor: record.color || '#6c5ce7',
      eventIcon: record.icon,
      originalStartDate: record.startDate || '',
      originalEndDate: record.endDate || '',
      offsetDays: 0,
    }
  }, [])

  const handleEventDragEnd = useCallback(() => {
    setRescheduleDrag(null)
    rescheduleRef.current = null
  }, [])

  const handleCellDragOver = useCallback((e: React.DragEvent, targetDate: Date) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (!rescheduleRef.current) return
    const origStart = parseISO(rescheduleRef.current.originalStartDate)
    const offset = Math.round((targetDate.getTime() - origStart.getTime()) / (1000 * 60 * 60 * 24))
    if (offset !== rescheduleRef.current.offsetDays) {
      rescheduleRef.current = { ...rescheduleRef.current, offsetDays: offset }
      setRescheduleDrag(prev => prev ? { ...prev, offsetDays: offset } : null)
    }
  }, [])

  const handleCellDrop = useCallback((e: React.DragEvent, targetDate: Date) => {
    e.preventDefault()
    const drag = rescheduleRef.current
    if (!drag) return
    const origStart = parseISO(drag.originalStartDate)
    const origEnd = parseISO(drag.originalEndDate)
    const offset = Math.round((targetDate.getTime() - origStart.getTime()) / (1000 * 60 * 60 * 24))
    if (offset === 0) { handleEventDragEnd(); return }
    const newStart = addDays(origStart, offset)
    const newEnd = addDays(origEnd, offset)
    const toISO = (d: Date) => {
      const pad = (n: number) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`
    }
    updateRecord(drag.eventId, {
      startDate: toISO(newStart),
      endDate: toISO(newEnd),
    })
    handleEventDragEnd()
  }, [updateRecord, handleEventDragEnd])

  const handleActionChoice = (action: ActionChoice, record?: RecordType) => {
    setActionModalOpen(false)
    if (!actionModalDate) return
    const dateStr = dateKey(actionModalDate)
    setSelectedDate(actionModalDate)

    switch (action) {
      case 'achieve':
        {
          const challenge = record || actionModalEvents.find(event => recordIsActiveOnDate(event, actionModalDate))
          if (challenge && recordIsActiveOnDate(challenge, actionModalDate)) {
            openChallengeEntry(challenge.id, dateStr)
          }
        }
        break
      case 'add':
        openRecordForm('event')
        break
      case 'add-note':
        openRecordForm('note')
        break
      case 'add-event':
        openRecordForm('event')
        break
      case 'add-task':
        openRecordForm('task')
        break
      case 'add-income':
        openRecordForm('finance')
        break
      case 'add-expense':
        openRecordForm('finance')
        break
      case 'add-finance':
        openRecordForm('finance')
        break
      case 'adjust':
        if (record) {
          openRecordForm(record.category, record.id)
        } else if (actionModalEvents.length === 1) {
          openRecordForm(actionModalEvents[0].category, actionModalEvents[0].id)
        } else {
          setSelectedDay(actionModalDate)
          setSelectedDayRecords(actionModalEvents)
        }
        break
      case 'disable':
        for (const ev of actionModalEvents) {
          const activeDates = ev.activeDates?.length ? ev.activeDates : getActiveDatesForCalendar(ev).map(dateKey)
          updateRecord(ev.id, { activeDates: activeDates.filter(date => date !== dateStr) })
        }
        break
      case 'edit':
        if (actionModalEvents[0]) openRecordForm(actionModalEvents[0].category, actionModalEvents[0].id)
        break
      case 'delete':
        if (actionModalEvents[0] && window.confirm(`ลบรายการ "${actionModalEvents[0].title}" หรือไม่?`)) {
          deleteRecord(actionModalEvents[0].id)
        }
        break
    }
  }
  const closeDayPanel = () => { setSelectedDay(null); setSelectedDayRecords(null) }
  const isInDragRange = (date: Date): boolean => {
    if (!isDragging || !dragStartDate || !dragEndDate) return false
    return isDateInRange(date, dragStartDate, dragEndDate)
  }

  const handleCreateForSelected = () => {
    if (selectedDates.length === 0) return
    const sorted = [...selectedDates].sort((a, b) => a.getTime() - b.getTime())
    setSelectedDate(sorted[0])
    setSelectedDateRange({ start: sorted[0], end: sorted[sorted.length - 1] })
    setSelectedCalendarDates(sorted)
    openRecordForm('event')
  }

  /* ───── render ───── */
  return (
    <div className="h-full min-h-0 flex flex-col relative">
      {/* Header: centered month with arrows */}
      <div className="flex items-center justify-center mb-2 shrink-0 gap-4">
        <button onClick={handlePrevMonth} className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"><ChevronLeft size={20} /></button>
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-white">
            {selectedDate.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })}
          </h2>
          <button onClick={handleToday} className="px-3 py-1 text-sm bg-primary-600/20 text-primary-400 rounded-lg hover:bg-primary-600/30 transition-colors">
            วันนี้
          </button>
        </div>
        <button onClick={handleNextMonth} className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"><ChevronRight size={20} /></button>
      </div>

      {/* Selection toolbar */}
      {selectedDates.length > 0 && (
        <div className="mb-4 px-4 py-2 bg-primary-600/20 border border-primary-500/30 rounded-lg flex items-center gap-3 text-sm">
          <Target size={16} className="text-primary-400" />
          <span className="text-primary-400 font-medium">เลือก {selectedDates.length} วัน</span>
          <span className="text-surface-400">
            ({formatDateShort([...selectedDates].sort((a, b) => a.getTime() - b.getTime())[0])}
            {selectedDates.length > 1 && ` – ${formatDateShort([...selectedDates].sort((a, b) => b.getTime() - a.getTime())[0])}`}
            )
          </span>
          <div className="flex-1" />
          <button onClick={handleCreateForSelected} className="px-3 py-1 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors text-xs font-medium flex items-center gap-1">
            <Plus size={14} /> สร้างอีเว้นต์
          </button>
          <button onClick={() => setLeaveRequestDates([...selectedDates])} className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors text-xs font-medium flex items-center gap-1">
            <Calendar size={14} /> สร้างวันลา
          </button>
          <button onClick={clearSelection} className="px-3 py-1 bg-surface-700 hover:bg-surface-600 text-surface-300 rounded-lg transition-colors text-xs">ยกเลิก (Esc)</button>
        </div>
      )}

      {/* Drag hint */}
      {isDragging && dragStartDate && dragEndDate && !isSameDay(dragStartDate, dragEndDate) && (
        <div className="mb-4 px-4 py-2 bg-secondary-600/20 border border-secondary-500/30 rounded-lg flex items-center gap-3 text-sm text-secondary-400">
          <Calendar size={16} />
          <span>ลากเลือก: {formatDateShort(dragStartDate)} – {formatDateShort(dragEndDate)}</span>
          <span className="text-surface-400">• ปล่อยเพื่อเลือก</span>
        </div>
      )}

      {/* Reschedule drag hint */}
      {rescheduleDrag && rescheduleDrag.offsetDays !== 0 && (
        <div className="mb-4 px-4 py-2 bg-success/15 border border-success/30 rounded-lg flex items-center gap-3 text-sm text-success">
          <span className="text-lg">{rescheduleDrag.eventIcon || '📅'}</span>
          <span className="font-medium">ย้าย "{rescheduleDrag.eventTitle}"</span>
          <span className="text-surface-400">
            {rescheduleDrag.offsetDays > 0 ? '+' : ''}{rescheduleDrag.offsetDays} วัน
          </span>
          <span className="text-surface-500 text-xs">• ปล่อยเพื่อย้าย</span>
        </div>
      )}

      {/* Week day headers */}
      <div className="grid grid-cols-7 gap-px mb-px shrink-0">
        {getWeekDaysThai(weekStartDay).map(day => (
          <div key={day} className="bg-surface-800 py-3 text-center text-sm font-medium text-surface-400">{day}</div>
        ))}
      </div>

      {/* ── Calendar: week rows with spanning bars ── */}
      <div className={`flex-1 min-h-0 flex flex-col bg-surface-700/50 rounded-2xl overflow-hidden p-1 ${isDragging ? 'select-none' : ''}`}>
        {weeks.map((week, weekIndex) => {
          const weekBars = eventBars.filter(b => b.weekIndex === weekIndex)

          return (
            <div key={weekIndex} className="relative flex-1 min-h-0">
              {/* Day cells */}
              <div className="h-full grid grid-cols-7 gap-1 p-1">
                {week.map((date, dayIndex) => {
                  const dayRecords = getRecordsForDay(date)
                  const multiDayPositions = getMultiDayPositions(visibleRecords, date)
                  const tints = multiDayPositions.map(p => p.color)
                  const isCurrentMonthDay = isCurrentMonth(date, selectedDate)
                  const isToday = isSameDayCheck(date, today)
                  const isSelected = isDateInArray(date, selectedDates)
                  const isInDrag = isInDragRange(date)
                  const isDragStart = dragStartDate && isSameDayCheck(date, dragStartDate)
                  const isDragEnd = dragEndDate && isSameDayCheck(date, dragEndDate)
                  const dk = dateKey(date)
                  const scrollOffset = dayScrollOffsets[dk] || 0

                  const isRescheduleTarget = rescheduleDrag && (() => {
                    const origStart = parseISO(rescheduleDrag.originalStartDate)
                    const target = addDays(origStart, rescheduleDrag.offsetDays)
                    return isSameDayCheck(date, target)
                  })()

                  // Tinted background from event colors (restored)
                  let bgStyle: React.CSSProperties = {}
                  if (tints.length > 0 && !isSelected) {
                    const primaryColor = tints[0]
                    if (tints.length === 1) {
                      bgStyle = { backgroundColor: primaryColor + '15' }
                    } else {
                      const colors = tints.slice(0, 3).map(c => `${c}12`)
                      bgStyle = { background: `linear-gradient(135deg, ${colors.join(', ')})` }
                    }
                  }

                  // Per-user challenge progress for events active on this day
                  const activeEventRecords = dayRecords.filter(r => r.category === 'event' && r.challengeType && r.startDate && r.endDate)
                  const dayUserProgress: { userId: string; userName: string; userColor: string; total: number }[] = []
                  let dayOverallTotal = 0
                  let dayTarget = 0
                  const dkForProgress = dateKey(date)
                  for (const ev of activeEventRecords) {
                    dayTarget = ev.targetValue || 0
                    const dayEntries = challengeLookup[ev.id]?.[dkForProgress] || []
                    for (const entry of dayEntries) {
                      const val = entry.numericValue || 0
                      dayOverallTotal += val
                      const existing = dayUserProgress.find(u => u.userId === entry.userId)
                      if (existing) {
                        existing.total += val
                      } else {
                        const user = allUsers.find(u => u.id === entry.userId)
                        dayUserProgress.push({
                          userId: entry.userId,
                          userName: user?.name || entry.userId,
                          userColor: user?.color || '#94a3b8',
                          total: val,
                        })
                      }
                    }
                  }

                  // Only show non-event data (tasks, notes, reminders) inside cells
                  const nonEventRecords = dayRecords.filter(r => r.category !== 'event')
                  const hasMoreLeft = scrollOffset > 0
                  const hasMoreRight = nonEventRecords.length > 3 && scrollOffset + 3 < nonEventRecords.length
                  const visibleRecords_ = nonEventRecords.slice(scrollOffset, scrollOffset + 3)

                  return (
                    <div
                      key={dayIndex}
                      className={`bg-surface-800 p-2 transition-all duration-200 rounded-xl overflow-hidden
                        ${!isCurrentMonthDay ? 'opacity-40' : ''}
                        ${isSelected ? 'bg-primary-600/15 ring-2 ring-primary-500/50 ring-inset shadow-[0_0_12px_rgba(108,92,231,0.4)]' : ''}
                        ${isInDrag ? 'bg-secondary-600/10' : ''}
                        ${isDragStart || isDragEnd ? 'bg-secondary-600/20' : ''}
                        ${isRescheduleTarget ? 'bg-success/15 ring-2 ring-success/50 ring-inset shadow-[0_0_12px_rgba(0,184,148,0.4)]' : ''}
                        ${isDragging ? 'cursor-grabbing' : rescheduleDrag ? 'cursor-move' : 'cursor-grab'}
                        hover:brightness-110 hover:shadow-[0_0_8px_rgba(108,92,231,0.2)]
                      `}
                      style={{ ...bgStyle, minHeight: 0 }}
                      onMouseDown={(e) => handleMouseDown(date, e)}
                      onMouseMove={() => handleMouseMove(date)}
                      onMouseUp={() => handleMouseUp(date)}
                      onDragOver={(e) => handleCellDragOver(e, date)}
                      onDrop={(e) => handleCellDrop(e, date)}
                    >
                      {/* Day number */}
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-sm font-medium
                          ${isToday && !isSelected ? 'bg-primary-600 text-white w-7 h-7 rounded-full flex items-center justify-center' : 'text-surface-300'}
                          ${isSelected ? 'bg-primary-500 text-white w-7 h-7 rounded-full flex items-center justify-center' : ''}
                          ${isDragStart || isDragEnd ? 'bg-secondary-500 text-white w-7 h-7 rounded-full flex items-center justify-center' : ''}
                        `}>
                          {date.getDate()}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {/* Holiday indicator */}
                          {selectedFilters.showHolidayOverlaps && (() => {
                            const dateStr = dateKey(date)
                            const holiday = THAI_HOLIDAYS.find(h => h.date === dateStr)
                            if (holiday) {
                              return <span className="text-[9px] leading-none" title={holiday.name}>🎉</span>
                            }
                            return null
                          })()}
                          {/* Appointment indicator */}
                          {selectedFilters.showAppointmentOverlaps && dayRecords.some(r => r.category === 'reminder' || r.reminderTime) && (
                            <span className="text-[9px] leading-none" title="มีนัดหมาย">📅</span>
                          )}
                          {dayRecords.length > 3 && (
                            <span className="text-[10px] text-surface-500">{dayRecords.length}</span>
                          )}
                        </div>
                      </div>

                      {/* ── Per-user challenge progress ── */}
                      {dayUserProgress.length > 0 && dayTarget > 0 && (
                        <div className="mt-1 flex flex-col gap-0.5">
                          {dayUserProgress.map(up => (
                            <div key={up.userId} className="flex items-center gap-1 text-[9px] leading-tight">
                              <span style={{ color: up.userColor }} className="truncate" title={up.userName}>{up.userName}</span>
                              <span className="text-surface-300 font-medium">{up.total.toLocaleString()}</span>
                            </div>
                          ))}
                          <div className="flex items-center gap-1 text-[9px] leading-tight font-medium">
                            <span className="text-surface-300">รวม</span>
                            <span className="text-white">{dayOverallTotal.toLocaleString()}</span>
                          </div>
                        </div>
                      )}

                      {/* ── Task / Note / Reminder indicators (no colored bars) ── */}
                      {nonEventRecords.length > 0 && (
                        <div className="mt-1">
                          <div className="flex items-center gap-0.5">
                            {hasMoreLeft && (
                              <button
                                className="w-4 h-4 flex items-center justify-center rounded bg-surface-700/80 hover:bg-surface-600 text-surface-400 hover:text-white transition-colors flex-shrink-0"
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => { e.stopPropagation(); handleDayScroll(dk, 'left') }}
                                title="เลื่อนซ้าย"
                              >
                                <ChevronLeft size={10} />
                              </button>
                            )}
                            <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                              {visibleRecords_.map(record => (
                                <div
                                  key={record.id}
                                  className="text-[9px] leading-tight truncate cursor-pointer hover:bg-surface-700/50 rounded px-0.5 transition-colors"
                                  style={{ color: record.color || '#94a3b8' }}
                                  title={`${record.title} – คลิกเพื่อแก้ไข`}
                                  onMouseDown={(e) => e.stopPropagation()}
                                  onClick={(e) => handleEventClick(e, record)}
                                >
                                  {record.icon || (record.category === 'task' ? '✅' : record.category === 'note' ? '📝' : '🔔')} {record.title}
                                </div>
                              ))}
                            </div>
                            {hasMoreRight && (
                              <button
                                className="w-4 h-4 flex items-center justify-center rounded bg-surface-700/80 hover:bg-surface-600 text-surface-400 hover:text-white transition-colors flex-shrink-0"
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => { e.stopPropagation(); handleDayScroll(dk, 'right') }}
                                title="เลื่อนขวา"
                              >
                                <ChevronRight size={10} />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>


            </div>
          )
        })}
      </div>



      {/* Action Choice Modal */}
      <ActionChoiceModal
        isOpen={actionModalOpen}
        date={actionModalDate}
        events={actionModalEvents}
        onSelect={handleActionChoice}
        onClose={() => setActionModalOpen(false)}
        canManage={actionModalEvents.some(event => !event.createdBy || event.createdBy === currentProfileId)}
      />

      {/* Empty Date Modal (kept for backward compatibility) */}
      <EmptyDateModal
        isOpen={emptyDateModalOpen}
        date={emptyDateModalDate}
        onClose={() => setEmptyDateModalOpen(false)}
      />

      {leaveRequestDates && (
        <LeaveRequestModal
          dates={leaveRequestDates}
          onClose={() => { setLeaveRequestDates(null); clearSelection() }}
        />
      )}

      {/* Day Summary Panel (for empty days) */}
      {daySummaryOpen && daySummaryDate && (
        <div className="absolute right-0 top-0 z-50 p-4">
          <DaySummaryPanel
            date={daySummaryDate}
            onClose={() => setDaySummaryOpen(false)}
          />
        </div>
      )}

      {/* Goal Progress Panel (for days with goals) */}
      {goalProgressOpen && goalProgressDate && goalProgressRecord && (
        <div className="absolute right-0 top-0 z-50 p-4">
          <GoalProgressPanel
            date={goalProgressDate}
            record={goalProgressRecord}
            onClose={() => setGoalProgressOpen(false)}
          />
        </div>
      )}

      {/* Day Detail Panel */}
      {selectedDay && selectedDayRecords && (
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-surface-800 border-l border-surface-700 shadow-2xl z-40 flex flex-col">
          <div className="flex items-center justify-between p-4 border-b border-surface-700">
            <div>
              <h3 className="font-semibold text-white">
                {selectedDay.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long' })}
              </h3>
              <p className="text-sm text-surface-400">{selectedDayRecords.length} รายการ</p>
            </div>
            <button onClick={closeDayPanel} className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"><X size={18} /></button>
          </div>
          <div className="flex-1 overflow-auto p-4 space-y-3">
            {selectedDayRecords.map(record => (
              <div key={record.id} className="card-hover flex items-start gap-3" onClick={() => { closeDayPanel(); openRecordForm(record.category, record.id) }}>
                <div className="w-1 h-full min-h-[40px] rounded-full flex-shrink-0" style={{ backgroundColor: record.color || '#6c5ce7' }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">{record.icon || '📅'}</span>
                    <h4 className="font-medium text-white truncate">{record.title}</h4>
                  </div>
                  {record.description && <p className="text-sm text-surface-400 line-clamp-2 mb-2">{record.description}</p>}
                  <div className="flex items-center gap-3 text-xs text-surface-500">
                    <span>{record.category}</span>
                    {record.startDate && record.endDate && (
                      <span>{formatTime(record.startDate)} – {formatTime(record.endDate)}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="p-4 border-t border-surface-700">
            <button
              onClick={() => { setSelectedDate(selectedDay); closeDayPanel(); openRecordForm('event') }}
              className="w-full btn-primary justify-center"
            >
              <Plus size={18} /><span>เพิ่มอีเว้นต์วันนี้</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
