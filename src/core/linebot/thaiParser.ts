// Thai Natural Language Parser for LINE Bot Commands
// Supports casual Thai text and voice input

export interface ParsedCommand {
  action: 'income' | 'expense' | 'transfer' | 'balance' | 'history' | 'help' | 'goal' | 'create_goal' | 'update_goal' | 'note' | 'appointment' | 'task' | 'account_list' | 'account_info' | 'receipt' | 'unknown'
  amount?: number
  description?: string
  accountName?: string
  toAccountName?: string
  date?: string
  time?: string
  category?: string
  goalName?: string
  goalTarget?: number
  goalDuration?: string
  participants?: string[]
  isReceipt?: boolean
  rawText: string
  confidence: number
}

// Thai number words
const THAI_NUMBERS: Record<string, number> = {
  'ศูนย์': 0, 'หนึ่ง': 1, 'สอง': 2, 'สาม': 3, 'สี่': 4, 'ห้า': 5,
  'หก': 6, 'เจ็ด': 7, 'แปด': 8, 'เก้า': 9, 'สิบ': 10,
  'ยี่สิบ': 20, 'สามสิบ': 30, 'สี่สิบ': 40, 'ห้าสิบ': 50,
  'หกสิบ': 60, 'เจ็ดสิบ': 70, 'แปดสิบ': 80, 'เก้าสิบ': 90,
  'ร้อย': 100, 'พัน': 1000, 'หมื่น': 10000, 'แสน': 100000, 'ล้าน': 1000000,
}

// Action keywords
const INCOME_KEYWORDS = ['รับ', 'ได้เงิน', 'เงินเดือน', 'รายรับ', 'ขาย', 'ได้', 'เข้า', 'ฝาก', 'เติม', 'โอนเข้า']
const EXPENSE_KEYWORDS = ['จ่าย', 'ซื้อ', 'เสีย', 'รายจ่าย', 'จ่ายไป', 'หมด', 'ใช้', 'กิน', 'จาน', 'อาหาร', 'ค่า', 'โอนออก', 'ถอน']
const TRANSFER_KEYWORDS = ['โอน', 'ย้าย', 'ถอนเงินสด', 'โอนจาก', 'โอนไป']
const BALANCE_KEYWORDS = ['ยอดเงิน', 'เหลือเท่าไหร่', 'ดูยอด', 'ตรวจสอบ', 'เช็คเงิน', 'เงินคงเหลือ', 'ยอดคงเหลือ', 'เหลือ']
const HISTORY_KEYWORDS = ['ประวัติ', 'รายการ', 'ดูรายการ', 'ธุรกรรม', 'history', 'ล่าสุด']
const HELP_KEYWORDS = ['ช่วย', 'วิธีใช้', 'ทำไม', 'help', 'สั่งงาน']
const GOAL_KEYWORDS = ['เป้าหมาย', 'เก็บเงิน', 'ออม', 'goal', 'เหลืออีก']

// Note commands
const NOTE_KEYWORDS = ['จด', 'บันทึก', 'โน้ต', 'โน๊ต', 'note', 'จดไว้', 'เตือน', 'ไว้']

// Appointment commands
const APPOINTMENT_KEYWORDS = ['นัด', 'นัดหมาย', 'appointment', 'meeting', 'ประชุม', 'พบ', 'เจอนัด']

// Task commands
const TASK_KEYWORDS = ['งาน', 'task', 'todo', 'ทำ', 'เคลียร์', 'จัดการ', 'ส่ง', 'ส่งงาน', 'เสร็จ']

// Account commands
const ACCOUNT_LIST_KEYWORDS = ['บัญชีทั้งหมด', 'ดูบัญชี', 'บัญชีมีอะไรบ้าง', 'list account', 'บัญชี']
const ACCOUNT_INFO_KEYWORDS = ['ยอดบัญชี', 'ข้อมูลบัญชี', 'account info', 'เงินในบัญชี']

// Goal/Challenge commands
const CREATE_GOAL_KEYWORDS = ['สร้างชาเล้นจ์', 'สร้างเป้าหมาย', 'เริ่มเก็บเงิน', 'เปิดชาเล้นจ์']
const UPDATE_GOAL_KEYWORDS = ['อัพเดทเป้าหมาย', 'เก็บเงินเข้า', 'เพิ่มเงินเข้า', 'ฝากเข้าเป้าหมาย']

// Receipt keywords
const RECEIPT_KEYWORDS = ['สลิป', 'ใบเสร็จ', 'receipt', 'โอนผ่าน QR', 'สแกน QR']

// Time patterns
const TIME_PATTERNS: Array<{ pattern: RegExp; getTime: () => string }> = [
  { pattern: /ตอนเช้า|เช้า/, getTime: () => '09:00' },
  { pattern: /ตอนเที่ยง|เที่ยง/, getTime: () => '12:00' },
  { pattern: /ตอนบ่าย|บ่าย/, getTime: () => '14:00' },
  { pattern: /ตอนเย็น|เย็น/, getTime: () => '17:00' },
  { pattern: /ตอนค่ำ|ค่ำ/, getTime: () => '19:00' },
  { pattern: /(\d{1,2})\.?(\d{2})?\s*น\.?/, getTime: () => '' },
]

// Date patterns
const DATE_PATTERNS: Array<{ pattern: RegExp; getDate: () => string }> = [
  { pattern: /วันนี้|วันนี้เลย/, getDate: () => new Date().toISOString().split('T')[0] },
  { pattern: /เมื่อวาน/, getDate: () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().split('T')[0] } },
  { pattern: /พรุ่งนี้/, getDate: () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().split('T')[0] } },
  { pattern: /อาทิตย์นี้/, getDate: () => { const d = new Date(); d.setDate(d.getDate() + (7 - d.getDay())); return d.toISOString().split('T')[0] } },
  { pattern: /จันทร์/, getDate: () => { const d = new Date(); const diff = (1 + 7 - d.getDay()) % 7 || 7; d.setDate(d.getDate() + diff); return d.toISOString().split('T')[0] } },
  { pattern: /อังคาร/, getDate: () => { const d = new Date(); const diff = (2 + 7 - d.getDay()) % 7 || 7; d.setDate(d.getDate() + diff); return d.toISOString().split('T')[0] } },
  { pattern: /พุธ/, getDate: () => { const d = new Date(); const diff = (3 + 7 - d.getDay()) % 7 || 7; d.setDate(d.getDate() + diff); return d.toISOString().split('T')[0] } },
  { pattern: /พฤหัส/, getDate: () => { const d = new Date(); const diff = (4 + 7 - d.getDay()) % 7 || 7; d.setDate(d.getDate() + diff); return d.toISOString().split('T')[0] } },
  { pattern: /ศุกร์/, getDate: () => { const d = new Date(); const diff = (5 + 7 - d.getDay()) % 7 || 7; d.setDate(d.getDate() + diff); return d.toISOString().split('T')[0] } },
  { pattern: /เสาร์/, getDate: () => { const d = new Date(); const diff = (6 + 7 - d.getDay()) % 7 || 7; d.setDate(d.getDate() + diff); return d.toISOString().split('T')[0] } },
  { pattern: /อาทิตย์/, getDate: () => { const d = new Date(); const diff = (0 + 7 - d.getDay()) % 7 || 7; d.setDate(d.getDate() + diff); return d.toISOString().split('T')[0] } },
]

// Smart Category Detection
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  food: ['กาแฟ', 'coffee', 'ชา', 'นม', 'ข้าว', 'ก๋วยเตี๋ยว', 'อาหาร', 'กิน', ' dinner', ' lunch', ' breakfast', 'ขนม', 'น้ำผลไม้', 'ร้านอาหาร', 'ร้านก๋วยเตี๋ยว'],
  transport: ['แท็กซี่', 'รถไฟ', 'BTS', 'มอเตอร์ไซค์', 'น้ำมัน', 'เดินทาง', 'ค่าเดินทาง', 'ค่ารถ', 'ค่าน้ำมัน', 'ค่าประจำทาง'],
  bills: ['ค่าไฟ', 'ค่าน้ำ', 'ค่าเช่า', 'บิล', 'ค่าคอนโด', 'ค่าบ้าน'],
  phone: ['เน็ต', 'โทรศัพท์', 'internet', 'phone', 'ค่าเน็ต', 'ค่าโทร', 'ค่าอินเตอร์เน็ต'],
  shopping: ['ซื้อ', 'ช้อป', 'shopping', 'เสื้อผ้า', 'ซื้อของ', 'ช้อปปิ้ง', 'ตลาด', 'ห้าง'],
  health: ['หมอ', 'ยา', 'โรงพยาบาล', 'สุขภาพ', 'ค่าหมอ', 'ค่ายา', 'คลินิก', 'หมอฟัน'],
  education: ['ค่าเทอม', 'หนังสือ', 'เรียน', 'ค่าการศึกษา', 'ค่าอุปกรณ์'],
  credit_card: ['จ่ายบัตรเครดิต', 'บิลบัตรเครดิต', 'ชำระบัตรเครดิต'],
  salary: ['เงินเดือน', 'เดือน', 'salary'],
  freelance: ['ค่าจ้าง', 'งานพิเศษ', 'freelance'],
}

// Detect category from text (smart)
export function detectCategory(text: string): { category: string; confidence: number } {
  const lower = text.toLowerCase()
  let bestCategory = 'other'
  let bestConfidence = 0.3
  
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword.toLowerCase())) {
        const confidence = keyword.length > 3 ? 0.85 : 0.7
        if (confidence > bestConfidence) {
          bestCategory = category
          bestConfidence = confidence
        }
      }
    }
  }
  
  return { category: bestCategory, confidence: bestConfidence }
}

// Smart category label
export function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    food: '🍜 อาหาร',
    transport: '🚗 เดินทาง',
    bills: '🏠 ค่าสาธารณูปโภค',
    phone: '📱 โทรศัพท์/เน็ต',
    shopping: '🛒 ช้อปปิ้ง',
    health: '🏥 สุขภาพ',
    education: '📚 การศึกษา',
    credit_card: '💳 ชำระบัตรเครดิต',
    salary: '💵 เงินเดือน',
    freelance: '💼 งานพิเศษ',
    other: '📦 อื่นๆ',
  }
  return labels[category] || '📦 อื่นๆ'
}

// Extract amount from text
function extractAmount(text: string): number | undefined {
  // Try Thai number words first
  let amount = 0
  let hasThaiNumber = false
  for (const [word, value] of Object.entries(THAI_NUMBERS)) {
    if (text.includes(word)) {
      hasThaiNumber = true
      if (value >= 1000) {
        amount *= value
      } else {
        amount += value
      }
    }
  }
  if (hasThaiNumber && amount > 0) return amount

  // Try numeric patterns: 1000 | 1,000 | 1.500 | 1,500.50
  const numMatch = text.match(/(\d+(?:,\d{3})*(?:\.\d{1,2})?)/)
  if (numMatch) {
    return parseFloat(numMatch[1].replace(/,/g, ''))
  }

  return undefined
}

// Extract date from text
function extractDate(text: string): string | undefined {
  for (const { pattern, getDate } of DATE_PATTERNS) {
    if (pattern.test(text)) return getDate()
  }
  return undefined
}

// Extract account name hints
function extractAccountHint(text: string): string | undefined {
  const accountPatterns = [
    /บัญชี(\S+)/, /ธนาคาร(\S+)/, /เงินสด/, /钱包/, /กระเป๋า/,
    /กสิกร/, /ไทยพาณิชย์/, /กรุงเทพ/, /กรุงไทย/,
    /scb/, /kbank/, /bbl/,
  ]
  for (const pattern of accountPatterns) {
    const match = text.match(pattern)
    if (match) return match[0]
  }
  return undefined
}

// Clean description from command text
function cleanDescription(text: string, action: string): string {
  let cleaned = text
  // Remove action keywords
  const allKeywords = [...INCOME_KEYWORDS, ...EXPENSE_KEYWORDS, ...TRANSFER_KEYWORDS, ...BALANCE_KEYWORDS, ...HISTORY_KEYWORDS, ...HELP_KEYWORDS, ...GOAL_KEYWORDS]
  for (const kw of allKeywords) {
    cleaned = cleaned.replace(kw, '')
  }
  // Remove amounts
  cleaned = cleaned.replace(/\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?/g, '')
  // Remove Thai numbers
  for (const word of Object.keys(THAI_NUMBERS)) {
    cleaned = cleaned.replace(word, '')
  }
  // Remove dates
  cleaned = cleaned.replace(/วันนี้|เมื่อวาน|พรุ่งนี้/g, '')
  // Remove prepositions
  cleaned = cleaned.replace(/สำหรับ|เพื่อ|ของ|ที่|บาท|฿|元/g, '')
  // Clean whitespace
  cleaned = cleaned.replace(/\s+/g, ' ').trim()
  return cleaned || text
}

// Parse a Thai text command
export function parseThaiCommand(text: string): ParsedCommand {
  const normalized = text.toLowerCase().trim()
  const amount = extractAmount(text)
  const date = extractDate(text)
  const accountName = extractAccountHint(text)

  // Determine action (priority order matters)
  let action: ParsedCommand['action'] = 'unknown'
  let confidence = 0.5

  if (HELP_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'help'
    confidence = 0.95
  } else if (ACCOUNT_LIST_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'account_list'
    confidence = 0.9
  } else if (ACCOUNT_INFO_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'account_info'
    confidence = 0.9
  } else if (TRANSFER_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'transfer'
    confidence = 0.9
  } else if (BALANCE_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'balance'
    confidence = 0.9
  } else if (HISTORY_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'history'
    confidence = 0.85
  } else if (GOAL_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'goal'
    confidence = 0.8
  } else if (NOTE_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'note'
    confidence = 0.8
  } else if (APPOINTMENT_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'appointment'
    confidence = 0.85
  } else if (TASK_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'task'
    confidence = 0.8
  } else if (INCOME_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'income'
    confidence = amount ? 0.9 : 0.6
  } else if (EXPENSE_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'expense'
    confidence = amount ? 0.9 : 0.6
  }

  // Extract time for appointments
  let time: string | undefined
  if (action === 'appointment') {
    for (const { pattern, getTime } of TIME_PATTERNS) {
      const match = text.match(pattern)
      if (match) {
        time = getTime() || `${match[1]}:${match[2] || '00'}`
        break
      }
    }
  }

  // Extract toAccount for transfers
  let toAccountName: string | undefined
  if (action === 'transfer') {
    const toMatch = text.match(/ไป(?:บัญชี)?(\S+)|โอนไป(\S+)|ย้ายไป(\S+)/)
    if (toMatch) toAccountName = toMatch[1] || toMatch[2] || toMatch[3]
  }

  // Smart category detection
  const categoryResult = detectCategory(text)
  
  // Goal/Challenge detection
  let goalName: string | undefined
  let goalTarget: number | undefined
  let goalDuration: string | undefined
  let participants: string[] | undefined
  
  if (CREATE_GOAL_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'create_goal'
    confidence = 0.9
    
    // Extract goal name (text between keywords and amount)
    const goalMatch = text.match(/(?:สร้างชาเล้นจ์|สร้างเป้าหมาย|เริ่มเก็บเงิน|เปิดชาเล้นจ์)\s+(.+?)\s+(?:\d)/)
    if (goalMatch) goalName = goalMatch[1].trim()
    
    // Extract target amount
    goalTarget = amount
    
    // Extract duration
    const durationMatch = text.match(/(\d+)\s*(เดือน|วัน|สัปดาห์|เดือน)/)
    if (durationMatch) goalDuration = `${durationMatch[1]} ${durationMatch[2]}`
    
    // Extract participants
    const withMatch = text.match(/(?:กับ|กับคนชื่อ|ร่วมกับ)\s+(.+)/)
    if (withMatch) participants = withMatch[1].split(/[,+]/).map(p => p.trim())
  }
  
  if (UPDATE_GOAL_KEYWORDS.some(k => normalized.includes(k))) {
    action = 'update_goal'
    confidence = 0.9
  }

  // Receipt detection
  const isReceipt = RECEIPT_KEYWORDS.some(k => normalized.includes(k))
  if (isReceipt) {
    action = 'expense'
    confidence = 0.95
  }

  return {
    action,
    amount,
    description: cleanDescription(text, action),
    accountName,
    toAccountName,
    date,
    time,
    category: categoryResult.category,
    goalName,
    goalTarget,
    goalDuration,
    participants,
    isReceipt,
    rawText: text,
    confidence,
  }
}

// Generate help text in Thai
export function getHelpText(): string {
  return `🤖 วิธีสั่งงาน MyDesk Bot

💰 **รายรับ/รายจ่าย:**
• "รับเงินเดือน 25000"
• "จ่ายค่าอาหาร 150"
• "ซื้อกาแฟ 65 บาทวันนี้"
• "ซื้อของ 7-Eleven 750"

🏦 **โอนเงิน:**
• "โอนจากกสิกรไปเงินสด 500"
• "ถอนเงินสด 1000"

📝 **บันทึก/โน้ต:**
• "จด ประชุมพรุ่งนี้"
• "บันทึก ซื้อของขวัญวันแม่"

📅 **นัดหมาย:**
• "นัดหมอฟันวันจันทร์ 14.00 น."
• "ประชุมทีมวันศุกร์ตอนบ่าย"

☑️ **งาน:**
• "งาน ส่งรายงานวันศุกร์"
• "เคลียร์ inbox"

🎯 **ชาเล้นจ์/เป้าหมาย:**
• "สร้างชาเล้นจ์เก็บเงินทริปญี่ปุ่น 30000 3 เดือน กับปรางฤทัย"
• "เก็บเงิน 1000" (อัพเดทเป้าหมาย)
• "เหลืออีกเท่าไหร่" (ดูความคืบหน้า)

📊 **สอบถาม:**
• "ยอดเงิน" หรือ "เหลือเท่าไหร่"
• "ประวัติ" หรือ "ดูรายการล่าสุด"
• "บัญชีทั้งหมด" — ดูบัญชีทั้งหมด

📸 **สลิป:**
• "สลิป 750" (บันทึกรายจ่ายจากสลิป)

💡 พิมพ์ "ช่วย" เพื่อดูข้อความนี้

✅ ระบบจะจำหมวดหมู่ให้อัตโนมัติ ไม่ต้องเลือกทุกครั้ง!`
}
