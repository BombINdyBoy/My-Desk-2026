import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import { PersonalAccount, SubAccount, Transaction } from '../types/personalAccount'
import { loadFromStorage, saveToStorage } from './storage'

interface PersonalAccountState {
  accounts: PersonalAccount[]
  subAccounts: SubAccount[]
  transactions: Transaction[]
  
  // Account CRUD
  addAccount: (data: Omit<PersonalAccount, 'id' | 'balance' | 'createdAt' | 'updatedAt'>) => Promise<PersonalAccount>
  updateAccount: (id: string, data: Partial<PersonalAccount>) => Promise<void>
  deleteAccount: (id: string) => Promise<void>
  
  // Sub-account CRUD
  addSubAccount: (data: Omit<SubAccount, 'id' | 'balance' | 'createdAt' | 'updatedAt'>) => Promise<SubAccount>
  updateSubAccount: (id: string, data: Partial<SubAccount>) => Promise<void>
  deleteSubAccount: (id: string) => Promise<void>
  
  // Transaction
  addTransaction: (data: Omit<Transaction, 'id' | 'createdAt'>) => Promise<Transaction>
  
  // Getters
  getAccountById: (id: string) => PersonalAccount | undefined
  getSubAccountsForAccount: (accountId: string) => SubAccount[]
  getTransactionsForAccount: (accountId: string) => Transaction[]
}

function persist(state: { accounts: PersonalAccount[]; subAccounts: SubAccount[]; transactions: Transaction[] }) {
  if (!window.electronAPI) {
    saveToStorage('personalAccounts', state.accounts)
    saveToStorage('subAccounts', state.subAccounts)
    saveToStorage('personalTransactions', state.transactions)
  }
}

export const usePersonalAccountStore = create<PersonalAccountState>((set, get) => ({
  accounts: loadFromStorage<PersonalAccount[]>('personalAccounts', []),
  subAccounts: loadFromStorage<SubAccount[]>('subAccounts', []),
  transactions: loadFromStorage<Transaction[]>('personalTransactions', []),
  
  addAccount: async (data) => {
    const now = new Date().toISOString()
    const account: PersonalAccount = {
      ...data,
      id: uuidv4(),
      balance: 0,
      createdAt: now,
      updatedAt: now,
    }
    set(state => {
      const accounts = [account, ...state.accounts]
      persist({ ...state, accounts })
      return { accounts }
    })
    return account
  },
  
  updateAccount: async (id, data) => {
    set(state => {
      const accounts = state.accounts.map(a => a.id === id ? { ...a, ...data, updatedAt: new Date().toISOString() } : a)
      persist({ ...state, accounts })
      return { accounts }
    })
  },
  
  deleteAccount: async (id) => {
    set(state => {
      const accounts = state.accounts.filter(a => a.id !== id)
      const subAccounts = state.subAccounts.filter(s => s.personalAccountId !== id)
      const transactions = state.transactions.filter(t => t.personalAccountId !== id)
      persist({ accounts, subAccounts, transactions })
      return { accounts, subAccounts, transactions }
    })
  },
  
  addSubAccount: async (data) => {
    const now = new Date().toISOString()
    const subAccount: SubAccount = {
      ...data,
      id: uuidv4(),
      balance: 0,
      createdAt: now,
      updatedAt: now,
    }
    set(state => {
      const subAccounts = [subAccount, ...state.subAccounts]
      persist({ ...state, subAccounts })
      return { subAccounts }
    })
    return subAccount
  },
  
  updateSubAccount: async (id, data) => {
    set(state => {
      const subAccounts = state.subAccounts.map(s => s.id === id ? { ...s, ...data, updatedAt: new Date().toISOString() } : s)
      persist({ ...state, subAccounts })
      return { subAccounts }
    })
  },
  
  deleteSubAccount: async (id) => {
    set(state => {
      const subAccounts = state.subAccounts.filter(s => s.id !== id)
      persist({ ...state, subAccounts })
      return { subAccounts }
    })
  },
  
  addTransaction: async (data) => {
    const now = new Date().toISOString()
    const transaction: Transaction = {
      ...data,
      id: uuidv4(),
      createdAt: now,
    }
    
    // Auto-update balances
    set(state => {
      let subAccounts = [...state.subAccounts]
      let accounts = [...state.accounts]
      
      // Update sub-account balance
      if (data.subAccountId) {
        subAccounts = subAccounts.map(s => {
          if (s.id === data.subAccountId) {
            const newBalance = data.type === 'income' 
              ? s.balance + data.amount 
              : s.balance - data.amount
            return { ...s, balance: Math.max(0, newBalance), updatedAt: now }
          }
          // For transfers, update target account
          if (data.type === 'transfer' && data.toAccountId && s.id === data.toAccountId) {
            return { ...s, balance: s.balance + data.amount, updatedAt: now }
          }
          return s
        })
      }
      
      // Update personal account balance
      accounts = accounts.map(a => {
        if (a.id === data.personalAccountId) {
          const newBalance = data.type === 'income' 
            ? a.balance + data.amount 
            : a.balance - data.amount
          return { ...a, balance: Math.max(0, newBalance), updatedAt: now }
        }
        return a
      })
      
      const transactions = [transaction, ...state.transactions]
      persist({ accounts, subAccounts, transactions })
      return { accounts, subAccounts, transactions }
    })
    
    return transaction
  },
  
  getAccountById: (id) => get().accounts.find(a => a.id === id),
  getSubAccountsForAccount: (accountId) => get().subAccounts.filter(s => s.personalAccountId === accountId),
  getTransactionsForAccount: (accountId) => get().transactions.filter(t => t.personalAccountId === accountId),
}))
