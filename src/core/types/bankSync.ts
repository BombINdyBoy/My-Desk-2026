// ========== Bank & Wallet Sync Types ==========

export type BankSyncProvider =
  | 'promptpay'         // PromptPay
  | 'truewallet'        // TrueMoney Wallet
  | 'rabbit_linepay'    // Rabbit LINE Pay
  | 'airpay'            // AirPay
  | 'promptpay_mobile'  // Mobile Banking via PromptPay
  | 'sms_parser'        // Generic SMS parser
  | 'csv_import'        // Manual CSV import
  | 'ocr_screenshot'    // Screenshot OCR

export type SyncStatus = 'active' | 'paused' | 'error' | 'disconnected'

export interface BankAccount {
  id: string
  userId: string
  bankId: string       // Thai bank ID
  bankName: string
  accountName: string
  accountNumber: string
  
  // Sync settings
  syncProvider: BankSyncProvider
  syncEnabled: boolean
  lastSyncAt?: string
  syncStatus: SyncStatus
  
  // SMS parsing
  smsPhoneNumber?: string   // Number that sends SMS alerts
  smsPatterns?: SMSPattern[]
  
  // Linked to personal account
  personalAccountId?: string
  subAccountId?: string
  
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface WalletAccount {
  id: string
  userId: string
  walletType: WalletType
  walletName: string
  phoneNumber?: string
  
  // Sync settings
  syncEnabled: boolean
  lastSyncAt?: string
  syncStatus: SyncStatus
  
  // Balance
  balance: number
  
  // Linked to personal account
  personalAccountId?: string
  subAccountId?: string
  
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type WalletType =
  | 'truewallet'
  | 'linepay'
  | 'airpay'
  | 'shopeepay'
  | 'grabpay'
  | 'dsn'
  | 'other'

export interface SMSPattern {
  id: string
  bankId: string
  pattern: RegExp
  fields: SMSFieldMapping
  isActive: boolean
}

export interface SMSFieldMapping {
  amount: number        // Group index for amount
  date?: number         // Group index for date
  time?: number         // Group index for time
  type?: number         // Group index for transaction type (income/expense)
  reference?: number    // Group index for reference number
  balance?: number      // Group index for balance
  description?: number  // Group index for description
}

export interface SyncedTransaction {
  id: string
  bankAccountId?: string
  walletAccountId?: string
  userId: string
  
  // Transaction details
  type: 'income' | 'expense' | 'transfer'
  amount: number
  description: string
  reference?: string
  
  // Source
  source: 'sms' | 'csv' | 'ocr' | 'manual'
  rawMessage?: string   // Original SMS/text
  parsedAt: string
  
  // Date
  transactionDate: string
  transactionTime?: string
  
  // Matching
  matchedPersonalAccountId?: string
  matchedSubAccountId?: string
  matchedTransactionId?: string  // If matched to existing transaction
  
  // Status
  status: 'pending' | 'confirmed' | 'rejected'
  confirmedAt?: string
  confirmedBy?: string
  
  createdAt: string
  updatedAt: string
}

export interface BankSyncLog {
  id: string
  bankAccountId: string
  syncType: 'sms' | 'csv' | 'ocr' | 'manual'
  status: 'success' | 'error' | 'partial'
  
  // Stats
  totalParsed: number
  totalMatched: number
  totalNew: number
  totalErrors: number
  
  // Error details
  errors?: string[]
  
  // Duration
  startedAt: string
  completedAt: string
  durationMs: number
}

// ========== Thai Bank SMS Patterns ==========

export const THAI_BANK_SMS_PATTERNS: Record<string, {
  bankName: string
  patterns: Array<{
    regex: RegExp
    type: 'income' | 'expense' | 'transfer'
    description: string
  }>
}> = {
  kbank: {
    bankName: 'กสิกรไทย',
    patterns: [
      {
        regex: /โอนเข้า.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'income',
        description: 'โอนเข้า',
      },
      {
        regex: /โอนออก.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'expense',
        description: 'โอนออก',
      },
      {
        regex: /ถอน.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'expense',
        description: 'ถอนเงิน',
      },
    ],
  },
  scb: {
    bankName: 'ไทยพาณิชย์',
    patterns: [
      {
        regex: /SCB.*?โอน.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'income',
        description: 'โอนเข้า',
      },
      {
        regex: /SCB.*?หัก.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'expense',
        description: 'หักเงิน',
      },
    ],
  },
  bbl: {
    bankName: 'กรุงเทพ',
    patterns: [
      {
        regex: /BBL.*?รับ.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'income',
        description: 'รับเงิน',
      },
      {
        regex: /BBL.*?จ่าย.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'expense',
        description: 'จ่ายเงิน',
      },
    ],
  },
  krungthai: {
    bankName: 'กรุงไทย',
    patterns: [
      {
        regex: /KTB.*?เข้า.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'income',
        description: 'เงินเข้า',
      },
      {
        regex: /KTB.*?ออก.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'expense',
        description: 'เงินออก',
      },
    ],
  },
  truewallet: {
    bankName: 'TrueMoney Wallet',
    patterns: [
      {
        regex: /TrueMoney.*?รับ.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'income',
        description: 'รับเงิน',
      },
      {
        regex: /TrueMoney.*?จ่าย.*?(\d[\d,]*\.?\d*)\s*บาท.*?คงเหลือ\s*([\d,]*\.?\d*)/,
        type: 'expense',
        description: 'จ่ายเงิน',
      },
    ],
  },
}

// Helper: Parse amount from Thai text
export function parseThaiAmount(text: string): number {
  // Remove commas and spaces
  const cleaned = text.replace(/[,\s]/g, '')
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : num
}

// Helper: Parse SMS message
export function parseSMSMessage(
  message: string,
  bankId: string
): {
  type: 'income' | 'expense' | 'transfer'
  amount: number
  balance?: number
  description: string
  date?: string
  time?: string
} | null {
  const bankPatterns = THAI_BANK_SMS_PATTERNS[bankId]
  if (!bankPatterns) return null

  for (const pattern of bankPatterns.patterns) {
    const match = message.match(pattern.regex)
    if (match) {
      return {
        type: pattern.type,
        amount: parseThaiAmount(match[1]),
        balance: match[2] ? parseThaiAmount(match[2]) : undefined,
        description: pattern.description,
        date: extractDateFromSMS(message),
        time: extractTimeFromSMS(message),
      }
    }
  }

  return null
}

// Helper: Extract date from SMS
function extractDateFromSMS(message: string): string | undefined {
  // Thai date format: 23/08/2026 or 23 ส.ค. 2026
  const dateMatch = message.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/)
  if (dateMatch) {
    const [, day, month, year] = dateMatch
    const fullYear = year.length === 2 ? `20${year}` : year
    return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  }

  // Thai month names
  const thaiMonths: Record<string, string> = {
    'ม.ค.': '01', 'ก.พ.': '02', 'มี.ค.': '03', 'เม.ย.': '04',
    'พ.ค.': '05', 'มิ.ย.': '06', 'ก.ค.': '07', 'ส.ค.': '08',
    'ก.ย.': '09', 'ต.ค.': '10', 'พ.ย.': '11', 'ธ.ค.': '12',
  }

  const thaiDateMatch = message.match(/(\d{1,2})\s*(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)\s*(\d{2,4})/)
  if (thaiDateMatch) {
    const [, day, monthStr, year] = thaiDateMatch
    const month = thaiMonths[monthStr]
    const fullYear = year.length === 2 ? `20${year}` : year
    return `${fullYear}-${month}-${day.padStart(2, '0')}`
  }

  return undefined
}

// Helper: Extract time from SMS
function extractTimeFromSMS(message: string): string | undefined {
  const timeMatch = message.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/)
  if (timeMatch) {
    const [, hour, min, sec] = timeMatch
    return `${hour.padStart(2, '0')}:${min}:${sec || '00'}`
  }
  return undefined
}

// Helper: Parse CSV transaction data
export function parseCSVTransactions(
  csvContent: string,
  bankId: string
): Array<{
  date: string
  time?: string
  type: 'income' | 'expense' | 'transfer'
  amount: number
  description: string
  reference?: string
}> {
  const lines = csvContent.split('\n')
  const transactions: Array<{
    date: string
    time?: string
    type: 'income' | 'expense' | 'transfer'
    amount: number
    description: string
    reference?: string
  }> = []

  // Skip header line
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue

    const cols = line.split(',').map(col => col.trim().replace(/"/g, ''))
    
    // Expected format: date, time, description, amount, type, reference
    if (cols.length >= 4) {
      const date = cols[0]
      const time = cols[1] || undefined
      const description = cols[2]
      const amountStr = cols[3].replace(/[,\s]/g, '')
      const amount = parseFloat(amountStr)
      
      if (!isNaN(amount) && amount > 0) {
        // Determine type from amount or description
        let type: 'income' | 'expense' | 'transfer' = 'expense'
        if (cols[4]) {
          type = cols[4].toLowerCase().includes('income') || cols[4].includes('รายรับ') ? 'income' : 'expense'
        } else if (description.includes('โอนเข้า') || description.includes('รายรับ')) {
          type = 'income'
        } else if (description.includes('โอนออก') || description.includes('รายจ่าย')) {
          type = 'expense'
        }

        transactions.push({
          date,
          time,
          type,
          amount,
          description,
          reference: cols[5] || undefined,
        })
      }
    }
  }

  return transactions
}

// Helper: Generate CSV import template
export function generateCSVTemplate(): string {
  return `วันที่,เวลา,รายละเอียด,จำนวนเงิน,ประเภท(รายรับ/รายจ่าย),อ้างอิง
2026-08-23,09:00,เงินเดือน,25000,รายรับ,SAL-001
2026-08-23,12:30,ค่าอาหาร,150,รายจ่าย,FD-001
2026-08-23,14:00,โอนเข้าบัญชี,5000,รายรับ,TR-001`
}

// Helper: Wallet Type Labels
export const WALLET_TYPE_LABELS: Record<WalletType, { label: string; icon: string; color: string }> = {
  truewallet: { label: 'TrueMoney Wallet', icon: '💳', color: '#ff5722' },
  linepay: { label: 'Rabbit LINE Pay', icon: '🐰', color: '#00c300' },
  airpay: { label: 'AirPay', icon: '💨', color: '#2196f3' },
  shopeepay: { label: 'ShopeePay', icon: '🛍️', color: '#ee4d2d' },
  grabpay: { label: 'GrabPay', icon: '🚗', color: '#00b14f' },
  dsn: { label: 'D Society', icon: '🎭', color: '#9c27b0' },
  other: { label: 'อื่นๆ', icon: '💰', color: '#607d8b' },
}

// Helper: Sync Status Labels
export const SYNC_STATUS_LABELS: Record<SyncStatus, { label: string; icon: string; color: string }> = {
  active: { label: 'เชื่อมต่อแล้ว', icon: '🟢', color: '#10b981' },
  paused: { label: 'หยุดชั่วคราว', icon: '⏸️', color: '#f59e0b' },
  error: { label: 'ข้อผิดพลาด', icon: '🔴', color: '#ef4444' },
  disconnected: { label: 'ไม่เชื่อมต่อ', icon: '⚫', color: '#64748b' },
}
