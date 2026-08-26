import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import { BankAccount, BankAccountType } from '../types/bankAccount'
import { loadFromStorage, saveToStorage } from './storage'

interface BankAccountState {
  accounts: BankAccount[]
  setAccounts: (accounts: BankAccount[]) => void
  addAccount: (data: Omit<BankAccount, 'id' | 'createdAt' | 'updatedAt'>) => Promise<BankAccount>
  updateAccount: (id: string, data: Partial<BankAccount>) => Promise<void>
  deleteAccount: (id: string) => Promise<void>
  getAccountById: (id: string) => BankAccount | undefined
}

const typeConfig: Record<BankAccountType, { label: string; icon: string }> = {
  savings: { label: 'เงินเก็บ', icon: '🏦' },
  income_expense: { label: 'รายรับ/รายจ่าย', icon: '💰' },
  family: { label: 'บัญชีครอบครัว', icon: '👨‍👩‍👧‍👦' },
  company: { label: 'บัญชีบริษัท', icon: '🏢' },
  cash: { label: 'เงินสด', icon: '💵' },
  other: { label: 'อื่นๆ', icon: '📋' },
}

function persist(accounts: BankAccount[]) {
  if (!window.electronAPI) saveToStorage('bankAccounts', accounts)
}

export const useBankAccountStore = create<BankAccountState>((set, get) => ({
  accounts: loadFromStorage<BankAccount[]>('bankAccounts', []),
  
  setAccounts: (accounts) => { set({ accounts }); persist(accounts) },
  
  addAccount: async (data) => {
    const now = new Date().toISOString()
    const account: BankAccount = {
      ...data,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    }
    set(state => {
      const accounts = [account, ...state.accounts]
      persist(accounts)
      return { accounts }
    })
    return account
  },
  
  updateAccount: async (id, data) => {
    const now = new Date().toISOString()
    set(state => {
      const accounts = state.accounts.map(a => 
        a.id === id ? { ...a, ...data, updatedAt: now } : a
      )
      persist(accounts)
      return { accounts }
    })
  },
  
  deleteAccount: async (id) => {
    set(state => {
      const accounts = state.accounts.filter(a => a.id !== id)
      persist(accounts)
      return { accounts }
    })
  },
  
  getAccountById: (id) => get().accounts.find(a => a.id === id),
}))

// Helper functions
export function getBankAccountTypeLabel(type: BankAccountType): string {
  return typeConfig[type]?.label || 'อื่นๆ'
}

export function getBankAccountTypeIcon(type: BankAccountType): string {
  return typeConfig[type]?.icon || '📋'
}
