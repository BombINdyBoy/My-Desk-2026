// Personal Account Types — Full Redesign

// ========== Account Categories ==========
export type AccountCategory = 'personal' | 'joint' | 'goal'

// ========== Sub-Account Types ==========
export type SubAccountType =
  | 'bank'           // บัญชีธนาคาร
  | 'credit_card'    // บัตรเครดิต
  | 'cash'           // เงินสด
  | 'e_wallet'       // กระเป๋าเงินอิเล็กทรอนิกส์
  | 'foreign_currency' // เงินตราต่างประเทศ
  | 'crypto'         // คริปโตเคอเรนซี่
  | 'savings_bond'   // พันธบัตรออมทรัพย์
  | 'stock'          // หุ้น

// ========== Account Roles ==========
export type AccountRole = 'owner' | 'joint' | 'child' | 'supplementary'

// ========== Family Members ==========
export interface FamilyMember {
  id: string
  name: string
  avatar?: string
  color: string
  relationship?: string  // เช่น สามี, ภรรยา, ลูกสาว, ลูกชาย
  createdAt: string
}

// ========== Account Member Permissions ==========
export interface AccountMember {
  memberId: string
  role: AccountRole
  canSpend: boolean
  canView: boolean
  canTransfer: boolean
  spendLimit?: number  // จำกัดวงเงินต่อครั้ง (ไม่บังคับ)
}

// ========== Personal Account (Main Container) ==========
export interface PersonalAccount {
  id: string
  name: string
  category: AccountCategory  // personal | joint | goal
  ownerId: string
  members: FamilyMember[]

  // Goal-specific fields (when category === 'goal')
  targetAmount?: number
  currentAmount?: number
  startDate?: string
  endDate?: string
  goalDescription?: string
  isCompleted?: boolean
  completedAt?: string

  color?: string
  icon?: string
  balance: number
  createdAt: string
  updatedAt: string
}

// ========== Sub-Account (Individual Account Within Container) ==========
export interface SubAccount {
  id: string
  personalAccountId: string
  name: string
  type: SubAccountType

  // Bank/Financial institution info
  bankId?: string           // Thai bank ID for logo
  bankName?: string
  remark?: string
  onlineUrl?: string
  accountName?: string
  accountNumber?: string
  swiftCode?: string        // for foreign currency
  branch?: string

  // Balance & limits
  balance: number
  creditLimit?: number      // for credit cards
  interestRate?: number     // for savings

  // Foreign currency
  currency?: string         // USD, EUR, JPY, etc.
  exchangeRate?: number     // current exchange rate to THB

  // Crypto
  cryptoSymbol?: string     // BTC, ETH, etc.
  walletAddress?: string

  // Shared features
  accountUsage: 'personal' | 'shared' | 'savings' | 'daily' | 'travel' | 'education'
  accountPurpose?: string
  members: AccountMember[]

  color?: string
  icon?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

// ========== Transaction ==========
export interface Transaction {
  id: string
  personalAccountId: string
  subAccountId?: string
  type: 'income' | 'expense' | 'transfer' | 'note' | 'appointment' | 'task'
  amount: number
  description: string
  category?: string        // food, transport, salary, etc.
  toAccountId?: string     // for transfers
  fromAccountId?: string   // for transfers
  currency?: string        // for foreign currency
  exchangeRate?: number    // for foreign currency
  date: string
  createdBy: string
  notes?: string
  createdAt: string
}

// ========== Helper: Account Category Labels ==========
export const CATEGORY_LABELS: Record<AccountCategory, { label: string; icon: string; description: string; color: string }> = {
  personal: {
    label: 'บัญชีส่วนตัว',
    icon: '👤',
    description: 'บัญชีธนาคาร บัตรเครดิต เงินสด กระเป๋าเงินอิเล็กทรอนิกส์ เงินตราต่างประเทศ คริปโต',
    color: '#8b5cf6',
  },
  joint: {
    label: 'บัญชีร่วม',
    icon: '🤝',
    description: 'เงินสำหรับใช้จ่ายร่วมกัน เงินฝากสะสม ทริปท่องเที่ยว เงินออมครอบครัว',
    color: '#06b6d4',
  },
  goal: {
    label: 'เป้าหมาย',
    icon: '🎯',
    description: 'เป้าหมายการออมเฉพาะทาง เช่น ทุนการศึกษา ซื้อบ้าน แต่งงาน',
    color: '#f59e0b',
  },
}

// ========== Helper: Sub-Account Type Labels ==========
export const SUB_TYPE_LABELS: Record<SubAccountType, { label: string; icon: string; color: string }> = {
  bank:              { label: 'บัญชีธนาคาร', icon: '🏦', color: '#3b82f6' },
  credit_card:       { label: 'บัตรเครดิต', icon: '💳', color: '#f59e0b' },
  cash:              { label: 'เงินสด', icon: '💵', color: '#10b981' },
  e_wallet:          { label: 'กระเป๋าเงินออนไลน์', icon: '📱', color: '#8b5cf6' },
  foreign_currency:  { label: 'เงินตราต่างประเทศ', icon: '💱', color: '#06b6d4' },
  crypto:            { label: 'คริปโตเคอเรนซี่', icon: '₿', color: '#f97316' },
  savings_bond:      { label: 'พันธบัตรออมทรัพย์', icon: '📜', color: '#64748b' },
  stock:             { label: 'หุ้น', icon: '📈', color: '#ec4899' },
}

// ========== Helper: Account Usage Labels ==========
export const USAGE_LABELS: Record<string, { label: string; icon: string; description: string }> = {
  personal:   { label: 'ส่วนตัว', icon: '👤', description: 'ใช้คนเดียว' },
  shared:     { label: 'ใช้ร่วม', icon: '🤝', description: 'บัญชีร่วม' },
  savings:    { label: 'เงินเก็บ', icon: '🏦', description: 'เก็บออม' },
  daily:      { label: 'หมุนเวียน', icon: '🔄', description: 'ใช้จ่ายรายวัน' },
  travel:     { label: 'ท่องเที่ยว', icon: '✈️', description: 'เงินทริป' },
  education:  { label: 'การศึกษา', icon: '📚', description: 'ทุนการศึกษา' },
}

// ========== Helper: Role Labels ==========
export const ROLE_LABELS: Record<AccountRole, { label: string; icon: string; color: string }> = {
  owner:         { label: 'เจ้าของ', icon: '👑', color: '#f59e0b' },
  joint:         { label: 'ร่วม', icon: '🤝', color: '#8b5cf6' },
  child:         { label: 'ลูก', icon: '👶', color: '#06b6d4' },
  supplementary: { label: 'บัตรเสริม', icon: '💳', color: '#ec4899' },
}

// ========== Helper: Common Currencies ==========
export const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', flag: '🇯🇵' },
  { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', flag: '🇨🇳' },
  { code: 'KRW', name: 'Korean Won', symbol: '₩', flag: '🇰🇷' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', flag: '🇸🇬' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', flag: '🇦🇺' },
]

// ========== Helper: Common Crypto ==========
export const CRYPTOS = [
  { symbol: 'BTC', name: 'Bitcoin', icon: '₿' },
  { symbol: 'ETH', name: 'Ethereum', icon: 'Ξ' },
  { symbol: 'USDT', name: 'Tether', icon: '₮' },
  { symbol: 'BNB', name: 'Binance Coin', icon: '◆' },
  { symbol: 'SOL', name: 'Solana', icon: '◎' },
]
