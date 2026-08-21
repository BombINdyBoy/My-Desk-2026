import { parseAssistantCommand, ParsedAssistantCommand } from './commandParser'
import { useRecordStore } from '../store/recordStore'
import { useChallengeStore } from '../store/challengeStore'
import { useUserStore } from '../store/userStore'
import { Record } from '../types/record'
import { dateKey } from '../utils/date'
import { recordIsActiveOnDate } from '../utils/recordFilters'

export interface AssistantResult {
  parsed: ParsedAssistantCommand
  ok: boolean
  message: string
  record?: Record
}

function findRecordByName(name?: string): Record | undefined {
  if (!name) return undefined
  const query = name.toLowerCase()
  return useRecordStore.getState().records.find(record => record.title.toLowerCase().includes(query))
}

function formatAmount(value: number): string {
  return `${value.toLocaleString('th-TH')} บาท`
}

function findProfileId(userName?: string): string {
  const users = useUserStore.getState().users
  return users.find(user => userName && user.name.includes(userName))?.id || users[0]?.id || 'user1'
}

export async function executeAssistantCommand(input: string): Promise<AssistantResult> {
  const parsed = parseAssistantCommand(input)
  const records = useRecordStore.getState()

  if (parsed.intent === 'create_task' && parsed.title) {
    const record = await records.addRecord({
      title: parsed.title,
      category: 'task',
      modules: ['task'],
      icon: '✅',
      color: '#00b894',
      createdBy: findProfileId(parsed.userName),
    })
    return { parsed, ok: true, message: `เพิ่มงาน “${record.title}” แล้ว`, record }
  }

  if (parsed.intent === 'create_event' && parsed.title && parsed.date) {
    const start = new Date(`${parsed.date}T${parsed.time || '09:00'}:00`)
    const end = new Date(start.getTime() + 60 * 60 * 1000)
    const record = await records.addRecord({
      title: parsed.title,
      category: 'event',
      modules: ['event'],
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      activeDates: [parsed.date],
      allDay: !parsed.time,
      icon: '📅',
      color: '#6c5ce7',
      participantIds: [findProfileId(parsed.userName)],
      createdBy: findProfileId(parsed.userName),
    })
    return { parsed, ok: true, message: `เพิ่มนัดหมาย “${record.title}” วันที่ ${parsed.date} แล้ว`, record }
  }

  if (parsed.intent === 'add_challenge_entry' && parsed.amount !== undefined && parsed.date) {
    const challenge = findRecordByName(parsed.challengeName)
    if (!challenge || !challenge.challengeType) {
      return { parsed, ok: false, message: `ยังหาเป้าหมาย “${parsed.challengeName || ''}” ที่เป็น Active Challenge ไม่พบ` }
    }
    if (!recordIsActiveOnDate(challenge, parsed.date)) {
      return { parsed, ok: false, message: `อีเว้นต์ “${challenge.title}” ไม่ได้เปิดใช้งานในวันที่ ${parsed.date}` }
    }
    await useChallengeStore.getState().upsertEntry({
      eventId: challenge.id,
      userId: findProfileId(parsed.userName),
      entryDate: dateKey(parsed.date),
      numericValue: parsed.amount,
      note: `บันทึกจากคำสั่ง: ${parsed.rawText}`,
    })
    return { parsed, ok: true, message: `บันทึก ${formatAmount(parsed.amount)} ใน “${challenge.title}” วันที่ ${parsed.date} แล้ว`, record: challenge }
  }

  if (parsed.intent === 'summarize_challenge') {
    const challenge = findRecordByName(parsed.challengeName)
    if (!challenge) return { parsed, ok: false, message: `ยังหาเป้าหมาย “${parsed.challengeName || ''}” ไม่พบ` }
    const entries = useChallengeStore.getState().entries.filter(entry => entry.eventId === challenge.id)
    const total = entries.reduce((sum, entry) => sum + (entry.numericValue || 0), 0)
    const target = challenge.targetValue || 0
    const percent = target ? (total / target * 100).toFixed(2) : '0.00'
    return { parsed, ok: true, message: `${challenge.title}: ${formatAmount(total)} / ${formatAmount(target)} (${percent}%)`, record: challenge }
  }

  if (parsed.intent === 'list_today') {
    const today = new Date()
    const todayRecords = records.records.filter(record => recordIsActiveOnDate(record, today))
    return { parsed, ok: true, message: todayRecords.length ? `วันนี้มี ${todayRecords.length} รายการ: ${todayRecords.map(record => record.title).join(', ')}` : 'วันนี้ยังไม่มีรายการ' }
  }

  return { parsed, ok: false, message: parsed.missingFields.length ? `ขอข้อมูลเพิ่ม: ${parsed.missingFields.join(', ')}` : 'ยังไม่เข้าใจคำสั่งนี้' }
}
