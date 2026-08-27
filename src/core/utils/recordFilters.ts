import { Record, RecordFilters, RepeatType } from '../types/record'
import { dateKey, recordsOverlapTime, parseISO } from './date'

export const thaiHolidays = [
  ['2026-01-01', 'วันขึ้นปีใหม่'], ['2026-02-16', 'วันมาฆบูชา'],
  ['2026-04-06', 'วันจักรี'], ['2026-04-13', 'วันสงกรานต์'], ['2026-04-14', 'วันสงกรานต์'],
  ['2026-04-15', 'วันสงกรานต์'], ['2026-05-01', 'วันแรงงานแห่งชาติ'], ['2026-05-04', 'วันฉัตรมงคล'],
  ['2026-05-11', 'วันวิสาขบูชา'], ['2026-06-03', 'วันเฉลิมพระชนมพรรษาสมเด็จพระราชินี'],
  ['2026-07-10', 'วันอาสาฬหบูชา'], ['2026-07-11', 'วันเข้าพรรษา'], ['2026-07-28', 'วันเฉลิมพระชนมพรรษา'],
  ['2026-08-12', 'วันแม่แห่งชาติ'], ['2026-10-13', 'วันคล้ายวันสวรรคต'], ['2026-10-23', 'วันปิยมหาราช'],
  ['2026-12-05', 'วันพ่อแห่งชาติ'], ['2026-12-10', 'วันรัฐธรรมนูญ'],
] as const

export function recordModules(record: Record): string[] {
  return Array.from(new Set([record.category, ...(record.modules || [])]))
}

export function recordIsActiveOnDate(record: Record, date: Date | string): boolean {
  if (!record.startDate || !record.endDate) return false
  const dateStr = dateKey(date)

  // Check skipDates first
  if (record.skipDates?.length && record.skipDates.includes(dateStr)) return false

  // If activeDates are explicitly set, use them
  if (record.activeDates?.length) return record.activeDates.includes(dateStr)

  const target = typeof date === 'string' ? parseISO(date) : date
  const start = parseISO(record.startDate)
  const end = parseISO(record.endDate)
  const repeat: RepeatType = record.repeat || 'none'

  // Not yet started or already ended
  if (target < new Date(`${dateStr}T00:00:00`) || target > new Date(`${dateStr}T23:59:59`)) return false
  if (target < start || target > end) return false

  // No repeat — simple range check
  if (repeat === 'none') return true

  // For recurring events, the event must have started
  if (target < start) return false

  switch (repeat) {
    case 'daily':
      return true

    case 'weekly':
      // Same day of week as the start date
      return target.getDay() === start.getDay()

    case 'monthly': {
      // Same day of month. If start is day 31 and target month has fewer days,
      // match the last day of the target month.
      const startDay = start.getDate()
      const targetDay = target.getDate()
      const daysInTargetMonth = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
      const effectiveStartDay = Math.min(startDay, daysInTargetMonth)
      return targetDay === effectiveStartDay
    }

    case 'yearly':
      // Same month and day as the start date
      return target.getMonth() === start.getMonth() && target.getDate() === start.getDate()

    default:
      return true
  }
}

export function recordVisibleTo(record: Record, profileId?: string): boolean {
  if (!record.participantIds?.length || !profileId) return true
  return record.participantIds.includes(profileId)
}

function overlapsFilterDate(record: Record, start: string, end: string): boolean {
  if (!start && !end) return true
  if (!record.startDate || !record.endDate) return false
  const from = start ? `${start}T00:00:00` : record.startDate
  const to = end ? `${end}T23:59:59` : record.endDate
  return record.startDate <= to && record.endDate >= from
}

function isHolidayRecord(record: Record): boolean {
  return thaiHolidays.some(([date]) => recordIsActiveOnDate(record, date))
}

export function getOverlappingRecordIds(records: Record[]): Set<string> {
  const result = new Set<string>()
  const dated = records.filter(record => record.startDate && record.endDate)
  for (let i = 0; i < dated.length; i++) {
    for (let j = i + 1; j < dated.length; j++) {
      if (recordsOverlapTime(dated[i], dated[j])) {
        result.add(dated[i].id)
        result.add(dated[j].id)
      }
    }
  }
  return result
}

export function filterRecords(records: Record[], filters: RecordFilters, profileId?: string): Record[] {
  const overlapping = getOverlappingRecordIds(records)
  return records.filter(record => {
    if (!recordVisibleTo(record, profileId)) return false
    if (filters.selectedUsers.length) {
      const owners = record.participantIds?.length ? record.participantIds : record.owner ? [record.owner] : []
      if (owners.length && !owners.some(id => filters.selectedUsers.includes(id))) return false
    }
    if (filters.selectedFinanceTypes.length && (!record.financeType || !filters.selectedFinanceTypes.includes(record.financeType))) return false
    if (filters.searchQuery && !`${record.title} ${record.description || ''} ${record.content || ''}`.toLowerCase().includes(filters.searchQuery.toLowerCase())) return false
    if (filters.selectedCategories.length && !recordModules(record).some(module => filters.selectedCategories.includes(module))) return false
    if (filters.selectedCustomCategories.length && !filters.selectedCustomCategories.includes(record.customCategoryId || '')) return false
    if (filters.showFinanceOnly && record.amount === undefined && !recordModules(record).includes('finance')) return false
    if (!overlapsFilterDate(record, filters.dateStart, filters.dateEnd)) return false
    if (filters.showHolidayOverlaps && !isHolidayRecord(record)) return false
    if (filters.showAppointmentOverlaps && !overlapping.has(record.id)) return false
    return true
  })
}

export function filterEntriesByDate<T extends { entryDate: string; userId: string }>(entries: T[], filters: RecordFilters): T[] {
  return entries.filter(entry => {
    if (filters.selectedUsers.length && !filters.selectedUsers.includes(entry.userId)) return false
    if (filters.dateStart && entry.entryDate < filters.dateStart) return false
    if (filters.dateEnd && entry.entryDate > filters.dateEnd) return false
    return true
  })
}
