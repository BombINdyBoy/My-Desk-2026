// Bank Account Types
export type BankAccountType = 'savings' | 'income_expense' | 'family' | 'company' | 'cash' | 'other'

export interface BankAccount {
  id: string
  name: string
  bankName: string
  accountName: string
  accountNumber: string
  type: BankAccountType
  color?: string
  icon?: string
  balance?: number
  createdAt: string
  updatedAt: string
}

export interface BankAccountWithType extends BankAccount {
  typeLabel: string
  typeIcon: string
}
