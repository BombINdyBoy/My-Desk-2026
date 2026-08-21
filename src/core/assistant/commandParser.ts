import { dateKey } from '../utils/date'

export type AssistantIntent =
  | 'create_task'
  | 'create_event'
  | 'add_challenge_entry'
  | 'summarize_challenge'
  | 'list_today'
  | 'unknown'

export interface ParsedAssistantCommand {
  rawText: string
  intent: AssistantIntent
  confidence: number
  title?: string
  amount?: number
  userName?: string
  date?: string
  time?: string
  challengeName?: string
  missingFields: string[]
}

const thaiMonths: Record<string, number> = {
  'ม.ค.': 1, 'มกราคม': 1, 'ก.พ.': 2, 'กุมภาพันธ์': 2, 'มี.ค.': 3, 'มีนาคม': 3,
  'เม.ย.': 4, 'เมษายน': 4, 'พ.ค.': 5, 'พฤษภาคม': 5, 'มิ.ย.': 6, 'มิถุนายน': 6,
  'ก.ค.': 7, 'กรกฎาคม': 7, 'ส.ค.': 8, 'สิงหาคม': 8, 'ก.ย.': 9, 'กันยายน': 9,
  'ต.ค.': 10, 'ตุลาคม': 10, 'พ.ย.': 11, 'พฤศจิกายน': 11, 'ธ.ค.': 12, 'ธันวาคม': 12,
}

function normalize(text: string) {
  return text.trim().replace(/\s+/g, ' ')
}

function parseDate(text: string): string | undefined {
  const now = new Date()
  if (/เมื่อวาน/.test(text)) now.setDate(now.getDate() - 1)
  else if (/พรุ่งนี้|พรุ่งนี|พรุ่ง/.test(text)) now.setDate(now.getDate() + 1)
  else if (!/วันนี้/.test(text)) {
    const match = text.match(/(\d{1,2})\s*(ม\.ค\.|มกราคม|ก\.พ\.|กุมภาพันธ์|มี\.ค\.|มีนาคม|เม\.ย\.|เมษายน|พ\.ค\.|พฤษภาคม|มิ\.ย\.|มิถุนายน|ก\.ค\.|กรกฎาคม|ส\.ค\.|สิงหาคม|ก\.ย\.|กันยายน|ต\.ค\.|ตุลาคม|พ\.ย\.|พฤศจิกายน|ธ\.ค\.|ธันวาคม)(?:\s*(\d{2,4}))?/)
    if (!match) return undefined
    const month = thaiMonths[match[2]]
    const year = match[3] ? Number(match[3]) - (Number(match[3]) > 2400 ? 543 : 0) : now.getFullYear()
    return dateKey(new Date(year, month - 1, Number(match[1])))
  }
  return dateKey(now)
}

function parseAmount(text: string): number | undefined {
  const withUnit = text.match(/([\d,]+(?:\.\d+)?)\s*(?:บาท|บ\.?)/i)
  if (withUnit) return Number(withUnit[1].replace(/,/g, ''))
  const numbers = [...text.matchAll(/[\d,]+(?:\.\d+)?/g)]
  const last = numbers[numbers.length - 1]?.[0]
  return last ? Number(last.replace(/,/g, '')) : undefined
}

function parseUser(text: string): string | undefined {
  if (/แฟน|ภรรยา|ภรรเมีย/.test(text)) return 'แฟน'
  if (/ลูก/.test(text)) return 'ลูก'
  if (/ผม|ฉัน|เรา/.test(text)) return 'ผม'
  return undefined
}

function parseTime(text: string): string | undefined {
  const match = text.match(/(\d{1,2})(?::(\d{2}))?\s*(?:น\.?|โมง)/)
  return match ? `${match[1].padStart(2, '0')}:${match[2] || '00'}` : undefined
}

export function parseAssistantCommand(input: string): ParsedAssistantCommand {
  const rawText = input
  const text = normalize(input)
  const date = parseDate(text)
  const userName = parseUser(text)
  const amount = parseAmount(text)
  const time = parseTime(text)

  if (/^(สรุป|รวม|ยอด|ดูยอด)/.test(text)) {
    const challengeName = text.replace(/^(สรุป|รวม|ยอด|ดูยอด)\s*/, '').replace(/วันนี้|เมื่อวาน|พรุ่งนี้/g, '').trim() || undefined
    return { rawText, intent: 'summarize_challenge', confidence: challengeName ? 0.95 : 0.75, challengeName, missingFields: [] }
  }

  if (/^(รายการวันนี้|วันนี้มีอะไร|ดูงานวันนี้|งานวันนี้)/.test(text)) {
    return { rawText, intent: 'list_today', confidence: 0.95, date: dateKey(new Date()), missingFields: [] }
  }

  if (/ออม|เก็บเงิน|เก็บตังค์|ฝากเงิน/.test(text)) {
    const challengeName = text.replace(/.*?(ออม|เก็บเงิน|เก็บตังค์|ฝากเงิน)\s*/, '').replace(/วันนี้|เมื่อวาน|พรุ่งนี้/g, '').replace(/[\d,]+(?:\.\d+)?\s*(?:บาท|บ\.?)?/g, '').replace(/ผม|ฉัน|แฟน|ลูก/g, '').trim() || undefined
    const missingFields: string[] = []
    if (!amount) missingFields.push('จำนวนเงิน')
    if (!challengeName) missingFields.push('ชื่อเป้าหมาย')
    return { rawText, intent: 'add_challenge_entry', confidence: amount && challengeName ? 0.95 : 0.65, amount, userName, date: date || dateKey(new Date()), challengeName, missingFields }
  }

  if (/^(นัด|นัดหมาย|นัดกับ)/.test(text)) {
    const title = text.replace(/^(นัดหมาย|นัดกับ|นัด)\s*/, '').replace(/\d{1,2}(?::\d{2})?\s*(?:น\.?|โมง)/, '').replace(/วันนี้|เมื่อวาน|พรุ่งนี้/g, '').trim()
    return { rawText, intent: 'create_event', confidence: title ? 0.9 : 0.55, title: title || undefined, date: date || dateKey(new Date()), time, missingFields: title ? [] : ['ชื่อการนัดหมาย'] }
  }

  if (/^(เพิ่มงาน|งาน|ทำ|ต้อง)/.test(text)) {
    const title = text.replace(/^(เพิ่มงาน|งาน|ทำ|ต้อง)\s*/, '').replace(/วันนี้|พรุ่งนี้|เมื่อวาน/g, '').trim()
    return { rawText, intent: 'create_task', confidence: title ? 0.85 : 0.55, title: title || undefined, date, missingFields: title ? [] : ['ชื่องาน'] }
  }

  return { rawText, intent: 'unknown', confidence: 0, missingFields: ['รูปแบบคำสั่ง'] }
}
