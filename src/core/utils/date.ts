import { format, parseISO, startOfMonth, endOfMonth, startOfWeek, endOfWeek, 
         eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths,
         isWithinInterval, startOfDay, endOfDay, differenceInDays, addDays } from 'date-fns'

// Re-export date-fns functions for use in components
export { format, parseISO, isSameDay, startOfWeek, endOfWeek, eachDayOfInterval, addDays }
import { th } from 'date-fns/locale'

// Format date in Thai
export function formatDateThai(date: Date | string, formatStr: string = 'd MMMM yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, formatStr, { locale: th })
}

// Format date short Thai (e.g., "20 ส.ค.")
export function formatDateShort(date: Date | string): string {
  return formatDateThai(date, 'd MMM')
}

// Format time (e.g., "10:00")
export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'HH:mm')
}

// Format a Date for native date/datetime-local inputs without converting through UTC.
export function toLocalDateInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function toLocalDateTimeInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${toLocalDateInput(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function dateKey(date: Date | string): string {
  if (typeof date === 'string') return date.slice(0, 10)
  return toLocalDateInput(date)
}

// Format date range (e.g., "20-25 ส.ค.")
export function formatDateRange(start: string, end: string): string {
  const startDate = parseISO(start)
  const endDate = parseISO(end)
  
  if (isSameMonth(startDate, endDate)) {
    const startDay = format(startDate, 'd')
    const endDay = format(endDate, 'd')
    const month = format(endDate, 'MMM', { locale: th })
    return `${startDay}-${endDay} ${month}`
  }
  
  return `${formatDateShort(startDate)} - ${formatDateShort(endDate)}`
}

// Get calendar days for month view (configurable week start)
export function getCalendarDays(date: Date, weekStartsOn: 0 | 1 = 1): Date[] {
  const monthStart = startOfMonth(date)
  const monthEnd = endOfMonth(date)
  const calStart = startOfWeek(monthStart, { weekStartsOn })
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: weekStartsOn as 0 | 1 })
  
  return eachDayOfInterval({ start: calStart, end: calEnd })
}

// Check if date is in current month
export function isCurrentMonth(date: Date, currentDate: Date): boolean {
  return isSameMonth(date, currentDate)
}

// Check if two dates are the same day
export function isSameDayCheck(date1: Date | string, date2: Date | string): boolean {
  const d1 = typeof date1 === 'string' ? parseISO(date1) : date1
  const d2 = typeof date2 === 'string' ? parseISO(date2) : date2
  return isSameDay(d1, d2)
}

// Check if record overlaps with a date (respecting skipDates)
export function recordOverlapsDate(record: { startDate?: string; endDate?: string; skipDates?: string[] }, date: Date): boolean {
  if (!record.startDate || !record.endDate) return false
  
  const recordStart = parseISO(record.startDate)
  const recordEnd = parseISO(record.endDate)
  
  if (!isWithinInterval(date, { start: startOfDay(recordStart), end: endOfDay(recordEnd) })) return false
  
  // Check if this date is in skipDates
  if (record.skipDates && record.skipDates.length > 0) {
    const dateStr = toLocalDateInput(date)
    if (record.skipDates.some(sd => sd === dateStr)) return false
  }
  
  return true
}

// Check if two records overlap in time
export function recordsOverlapTime(
  r1: { startDate?: string; endDate?: string },
  r2: { startDate?: string; endDate?: string }
): boolean {
  if (!r1.startDate || !r1.endDate || !r2.startDate || !r2.endDate) return false
  
  const r1Start = parseISO(r1.startDate)
  const r1End = parseISO(r1.endDate)
  const r2Start = parseISO(r2.startDate)
  const r2End = parseISO(r2.endDate)
  
  return r1Start < r2End && r2Start < r1End
}

// Calculate days remaining
export function daysRemaining(date: string): number {
  return differenceInDays(parseISO(date), new Date())
}

// Calculate progress percentage for date range
export function dateRangeProgress(start: string, end: string): number {
  const startDate = parseISO(start)
  const endDate = parseISO(end)
  const now = new Date()
  
  const totalDays = differenceInDays(endDate, startDate)
  const elapsedDays = differenceInDays(now, startDate)
  
  if (totalDays <= 0) return 100
  return Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100))
}

// Get week days (Thai names) - configurable start
export const weekDaysThaiSun = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']
export const weekDaysThaiMon = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.']
export const weekDaysThai = weekDaysThaiMon // default for backward compat

export function getWeekDaysThai(weekStartDay: 0 | 1): string[] {
  return weekStartDay === 0 ? weekDaysThaiSun : weekDaysThaiMon
}

// Get month names (Thai)
export const monthsThai = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
]

// Format Buddhist year (พ.ศ.)
export function formatBuddhistYear(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  const year = d.getFullYear() + 543
  return `${year}`
}
