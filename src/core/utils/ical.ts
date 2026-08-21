import { Record as CalendarRecord, RepeatType } from '../types/record'

/* ─── iCal date formatting ─── */

/** Convert ISO string to iCal date-time format (UTC) */
function toICalDateTime(isoString: string): string {
  const d = new Date(isoString)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}Z`
}

/** Convert ISO date-only string to iCal date format */
function toICalDate(isoString: string): string {
  const d = new Date(isoString)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

/** Convert iCal date-time to ISO string */
function fromICalDateTime(icalDate: string | undefined): string {
  if (!icalDate) return ''
  // Format: 20260821T143000Z or 20260821T143000
  const clean = icalDate.replace(/Z$/, '')
  const year = clean.slice(0, 4)
  const month = clean.slice(4, 6)
  const day = clean.slice(6, 8)
  const hour = clean.slice(9, 11)
  const min = clean.slice(11, 13)
  const sec = clean.slice(13, 15) || '00'
  return `${year}-${month}-${day}T${hour}:${min}:${sec}`
}

/** Convert iCal date to ISO date string */
function fromICalDate(icalDate: string | undefined): string {
  if (!icalDate) return ''
  const year = icalDate.slice(0, 4)
  const month = icalDate.slice(4, 6)
  const day = icalDate.slice(6, 8)
  return `${year}-${month}-${day}`
}

/* ─── Repeat type mapping ─── */

const RRULE_MAP: Record<RepeatType, string> = {
  none: '',
  daily: 'FREQ=DAILY',
  weekly: 'FREQ=WEEKLY',
  monthly: 'FREQ=MONTHLY',
  yearly: 'FREQ=YEARLY',
}

const FROM_RRULE: Record<string, RepeatType> = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
}

/* ─── Escape / unescape iCal text ─── */

function escapeICalText(text: string | undefined): string {
  if (!text) return ''
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
}

function unescapeICalText(text: string): string {
  return text
    .replace(/\\n/g, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
}

/* ─── Fold long lines (iCal spec: max 75 octets per line) ─── */

function foldLine(line: string): string {
  if (line.length <= 75) return line
  const lines: string[] = []
  let remaining = line
  while (remaining.length > 75) {
    lines.push(remaining.slice(0, 75))
    remaining = ' ' + remaining.slice(75)
  }
  lines.push(remaining)
  return lines.join('\r\n')
}

/* ─── Generate iCal ─── */

export function generateICal(records: CalendarRecord[]): string {
  const events = records.filter((r): r is CalendarRecord & { startDate: string; endDate: string } =>
    Boolean(r.startDate && r.endDate && r.category === 'event')
  )

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MyDesk//Calendar Export//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:MyDesk Calendar',
    'X-WR-TIMEZONE:Asia/Bangkok',
  ]

  for (const event of events) {
    const uid = `${event.id}@mydesk.local`
    const now = toICalDateTime(new Date().toISOString())

    lines.push('BEGIN:VEVENT')
    lines.push(foldLine(`UID:${uid}`))
    lines.push(foldLine(`DTSTAMP:${now}`))

    if (event.allDay) {
      lines.push(foldLine(`DTSTART;VALUE=DATE:${toICalDate(event.startDate)}`))
      // For all-day events, DTEND is exclusive (next day)
      const end = new Date(event.endDate)
      end.setDate(end.getDate() + 1)
      lines.push(foldLine(`DTEND;VALUE=DATE:${toICalDate(end.toISOString())}`))
    } else {
      lines.push(foldLine(`DTSTART:${toICalDateTime(event.startDate)}`))
      lines.push(foldLine(`DTEND:${toICalDateTime(event.endDate)}`))
    }

    lines.push(foldLine(`SUMMARY:${escapeICalText(event.title)}`))

    if (event.description) {
      lines.push(foldLine(`DESCRIPTION:${escapeICalText(event.description)}`))
    }

    if (event.color) {
      // X-APPLE-CALENDAR-COLOR for Apple calendars, COLOR for others
      lines.push(foldLine(`X-APPLE-CALENDAR-COLOR:${event.color}`))
      lines.push(foldLine(`COLOR:${event.color}`))
    }

    // RRULE for recurring events
    if (event.repeat && event.repeat !== 'none') {
      const rrule = RRULE_MAP[event.repeat]
      if (rrule) {
        lines.push(foldLine(`RRULE:${rrule}`))
      }
    }

    // Alarm reminder
    if (event.reminderTime) {
      lines.push('BEGIN:VALARM')
      lines.push('ACTION:DISPLAY')
      lines.push(foldLine(`DESCRIPTION:${escapeICalText(event.title)}`))
      lines.push('TRIGGER:PT0M')
      lines.push('END:VALARM')
    }

    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')

  return lines.join('\r\n')
}

/* ─── Parse iCal ─── */

interface ParsedEvent {
  uid: string
  title: string
  description?: string
  startDate: string
  endDate: string
  allDay: boolean
  color?: string
  repeat: RepeatType
  hasAlarm: boolean
}

function parseICalContent(content: string): ParsedEvent[] {
  // Normalize line endings
  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n')

  // Unfold lines (lines starting with space/tab are continuations)
  const unfolded = normalized.replace(/\n[ \t]/g, '')

  const events: ParsedEvent[] = []
  const eventBlocks = unfolded.split('BEGIN:VEVENT')

  for (let i = 1; i < eventBlocks.length; i++) {
    const block = eventBlocks[i].split('END:VEVENT')[0]
    const props: { [key: string]: string } = {}
    let hasAlarm = false

    const propLines = block.split('\n')
    for (const line of propLines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('BEGIN:VALARM')) {
        if (trimmed === 'BEGIN:VALARM') hasAlarm = true
        continue
      }
      if (trimmed === 'END:VALARM') continue

      // Parse property (could have parameters like DTSTART;VALUE=DATE:20260821)
      const colonIdx = trimmed.indexOf(':')
      if (colonIdx === -1) continue

      const keyPart = trimmed.slice(0, colonIdx)
      const value = trimmed.slice(colonIdx + 1)

      // Get the property name (before any parameters)
      const propName = keyPart.split(';')[0]
      props[propName] = value
    }

    // Determine if all-day
    const isAllDay = Boolean(keyPartHasValue(block, 'DTSTART;VALUE=DATE') ||
                     (props['DTSTART'] && /^\d{8}$/.test(props['DTSTART'])))

    // Parse dates
    let startDate = ''
    let endDate = ''

    if (isAllDay) {
      startDate = fromICalDate(props['DTSTART'] || '')
      // DTEND for all-day is exclusive, subtract 1 day
      if (props['DTEND']) {
        const end = new Date(fromICalDate(props['DTEND']))
        end.setDate(end.getDate() - 1)
        endDate = end.toISOString().split('T')[0]
      } else {
        endDate = startDate
      }
      startDate = startDate + 'T00:00:00'
      endDate = endDate + 'T23:59:59'
    } else {
      startDate = props['DTSTART'] ? fromICalDateTime(props['DTSTART']) : ''
      endDate = props['DTEND'] ? fromICalDateTime(props['DTEND']) : ''
    }

    // Parse repeat
    let repeat: RepeatType = 'none'
    if (props['RRULE']) {
      const freq = props['RRULE'].match(/FREQ=(\w+)/)?.[1]
      if (freq && FROM_RRULE[freq]) {
        repeat = FROM_RRULE[freq]
      }
    }

    // Parse color
    const color = props['X-APPLE-CALENDAR-COLOR'] || props['COLOR'] || undefined

    events.push({
      uid: props['UID'] || `imported-${Date.now()}-${i}`,
      title: props['SUMMARY'] ? unescapeICalText(props['SUMMARY']) : 'Imported Event',
      description: props['DESCRIPTION'] ? unescapeICalText(props['DESCRIPTION']) : undefined,
      startDate,
      endDate,
      allDay: isAllDay,
      color,
      repeat,
      hasAlarm,
    })
  }

  return events
}

function keyPartHasValue(block: string, prefix: string): boolean {
  return block.includes(prefix + ':')
}

/* ─── Public: Convert parsed events to Records ─── */

export function parseICalToRecords(content: string): Array<Omit<CalendarRecord, 'id' | 'createdAt' | 'updatedAt'>> {
  const events = parseICalContent(content)

  return events.map(event => ({
    title: event.title,
    description: event.description,
    category: 'event' as const,
    color: event.color || '#6c5ce7',
    icon: '📅',
    startDate: event.startDate,
    endDate: event.endDate,
    allDay: event.allDay,
    repeat: event.repeat,
    notification: event.hasAlarm,
    reminderTime: event.hasAlarm ? event.startDate : undefined,
  }))
}

/* ─── Public: count events in iCal content ─── */

export function countICalEvents(content: string): number {
  const matches = content.match(/BEGIN:VEVENT/g)
  return matches ? matches.length : 0
}
