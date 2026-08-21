import { Record, AccountBook, AccountBookWithStats } from '../types/record'

// Format currency in Thai Baht
export function formatCurrency(amount: number): string {
  return `฿${amount.toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}

// Format currency with sign
export function formatCurrencyWithSign(amount: number, type: 'income' | 'expense'): string {
  const sign = type === 'income' ? '+' : '-'
  return `${sign}${formatCurrency(Math.abs(amount))}`
}

// Calculate simple interest
// Formula: I = P * r * t
export function calculateSimpleInterest(
  principal: number,
  annualRate: number,
  years: number
): { interest: number; total: number; monthlyPayment: number } {
  const interest = principal * (annualRate / 100) * years
  const total = principal + interest
  const monthlyPayment = total / (years * 12)
  
  return { interest, total, monthlyPayment }
}

// Calculate compound interest
// Formula: A = P(1 + r/n)^(nt)
export function calculateCompoundInterest(
  principal: number,
  annualRate: number,
  years: number,
  compoundsPerYear: number = 12
): { interest: number; total: number; monthlyPayment: number } {
  const r = annualRate / 100
  const n = compoundsPerYear
  const t = years
  
  const total = principal * Math.pow(1 + r / n, n * t)
  const interest = total - principal
  const monthlyPayment = total / (years * 12)
  
  return { interest, total, monthlyPayment }
}

// Calculate credit card minimum payment
export function calculateCreditCardPayment(
  balance: number,
  annualRate: number,
  minPaymentPercent: number = 5,
  minPaymentAmount: number = 100
): {
  minPayment: number
  monthsToPayoff: number
  totalInterest: number
  totalPaid: number
} {
  const monthlyRate = annualRate / 100 / 12
  let remaining = balance
  let totalPaid = 0
  let months = 0
  const maxMonths = 600 // 50 years safety limit
  
  while (remaining > 0 && months < maxMonths) {
    const interest = remaining * monthlyRate
    const minPayment = Math.max(minPaymentAmount, remaining * (minPaymentPercent / 100))
    const payment = Math.min(minPayment, remaining + interest)
    
    remaining = remaining + interest - payment
    totalPaid += payment
    months++
    
    if (remaining < 0.01) remaining = 0
  }
  
  return {
    minPayment: Math.max(minPaymentAmount, balance * (minPaymentPercent / 100)),
    monthsToPayoff: months,
    totalInterest: totalPaid - balance,
    totalPaid
  }
}

// Calculate loan payment (annuity)
export function calculateLoanPayment(
  principal: number,
  annualRate: number,
  years: number
): {
  monthlyPayment: number
  totalPayment: number
  totalInterest: number
} {
  const monthlyRate = annualRate / 100 / 12
  const months = years * 12
  
  if (monthlyRate === 0) {
    return {
      monthlyPayment: principal / months,
      totalPayment: principal,
      totalInterest: 0
    }
  }
  
  const monthlyPayment = principal * (monthlyRate * Math.pow(1 + monthlyRate, months)) / 
                         (Math.pow(1 + monthlyRate, months) - 1)
  const totalPayment = monthlyPayment * months
  const totalInterest = totalPayment - principal
  
  return { monthlyPayment, totalPayment, totalInterest }
}

// Calculate savings goal progress
export function calculateSavingsProgress(
  currentAmount: number,
  targetAmount: number,
  startDate: string,
  endDate: string
): {
  progress: number
  dailyTarget: number
  daysRemaining: number
  amountRemaining: number
  onTrack: boolean
} {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const now = new Date()
  
  const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  const elapsedDays = Math.ceil((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  const daysRemaining = Math.max(0, totalDays - elapsedDays)
  
  const progress = Math.min(100, (currentAmount / targetAmount) * 100)
  const dailyTarget = daysRemaining > 0 ? (targetAmount - currentAmount) / daysRemaining : 0
  const amountRemaining = targetAmount - currentAmount
  
  // On track if progress >= expected progress
  const expectedProgress = totalDays > 0 ? (elapsedDays / totalDays) * 100 : 100
  const onTrack = progress >= expectedProgress
  
  return { progress, dailyTarget, daysRemaining, amountRemaining, onTrack }
}

// Group records by account book
export function groupRecordsByAccountBook(records: Record[]): Map<string, Record[]> {
  const grouped = new Map<string, Record[]>()
  
  records.forEach(record => {
    const bookId = record.accountBookId || 'uncategorized'
    if (!grouped.has(bookId)) {
      grouped.set(bookId, [])
    }
    grouped.get(bookId)!.push(record)
  })
  
  return grouped
}

// Calculate account book stats
export function calculateAccountBookStats(
  bookId: string,
  records: Record[]
): AccountBookWithStats | null {
  const bookRecords = records.filter(r => r.accountBookId === bookId)
  
  if (bookRecords.length === 0) return null
  
  const totalIncome = bookRecords
    .filter(r => r.financeType === 'income')
    .reduce((sum, r) => sum + (r.amount || 0), 0)
  
  const totalExpense = bookRecords
    .filter(r => r.financeType === 'expense')
    .reduce((sum, r) => sum + (r.amount || 0), 0)
  
  return {
    id: bookId,
    name: '',
    type: 'daily_wallet',
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    transactionCount: bookRecords.length,
    createdAt: '',
    updatedAt: ''
  }
}

// Filter records for savings account
export function filterSavingsRecords(records: Record[], category: string): Record[] {
  return records.filter(r => 
    r.category === 'finance' && 
    r.financeType === 'savings' &&
    r.tags?.includes(category)
  )
}

// Create savings account from filtered records
export function createSavingsAccountFromRecords(
  name: string,
  records: Record[],
  targetAmount: number,
  targetDate: string
): {
  account: Partial<AccountBook>
  records: Record[]
} {
  const totalSaved = records.reduce((sum, r) => sum + (r.amount || 0), 0)
  
  return {
    account: {
      name,
      type: 'savings_pool',
      targetAmount,
      targetDate,
      color: '#00b894',
      icon: '💰'
    },
    records
  }
}
