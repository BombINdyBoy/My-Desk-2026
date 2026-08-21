import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import { AccountBook, AccountBookWithStats } from '../types/record'
import { useRecordStore } from './recordStore'
import { loadFromStorage, saveToStorage } from './storage'

interface AccountBookState {
  accountBooks: AccountBook[]
  isLoading: boolean
  error: string | null
  
  // Actions
  setAccountBooks: (books: AccountBook[]) => void
  addAccountBook: (book: Omit<AccountBook, 'id' | 'createdAt' | 'updatedAt'>) => Promise<AccountBook>
  updateAccountBook: (id: string, updates: Partial<AccountBook>) => Promise<void>
  deleteAccountBook: (id: string) => Promise<void>
  
  // Computed
  getAccountBookStats: (id: string) => AccountBookWithStats | null
  getAccountBooksWithStats: () => AccountBookWithStats[]
  getAccountBooksByType: (type: AccountBook['type']) => AccountBook[]
  
  // Loading
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

function persistBooks(books: AccountBook[]) {
  if (!window.electronAPI) {
    saveToStorage('accountBooks', books)
  }
}

export const useAccountBookStore = create<AccountBookState>((set, get) => ({
  accountBooks: loadFromStorage<AccountBook[]>('accountBooks', []),
  isLoading: false,
  error: null,
  
  setAccountBooks: (accountBooks) => {
    set({ accountBooks })
    persistBooks(accountBooks)
  },
  
  addAccountBook: async (bookData) => {
    const now = new Date().toISOString()
    const newBook: AccountBook = {
      ...bookData,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now
    }
    
    // Save to database via IPC
    if (window.electronAPI) {
      await window.electronAPI.accountBooks.create(newBook)
    }
    
    set((state) => {
      const accountBooks = [newBook, ...state.accountBooks]
      persistBooks(accountBooks)
      return { accountBooks }
    })
    return newBook
  },
  
  updateAccountBook: async (id, updates) => {
    const now = new Date().toISOString()
    const updatedData = { ...updates, updatedAt: now }
    
    // Update in database via IPC
    if (window.electronAPI) {
      await window.electronAPI.accountBooks.update(id, updatedData)
    }
    
    set((state) => {
      const accountBooks = state.accountBooks.map(b => 
        b.id === id ? { ...b, ...updatedData } : b
      )
      persistBooks(accountBooks)
      return { accountBooks }
    })
  },
  
  deleteAccountBook: async (id) => {
    // Delete from database via IPC
    if (window.electronAPI) {
      await window.electronAPI.accountBooks.delete(id)
    }
    
    set((state) => {
      const accountBooks = state.accountBooks.filter(b => b.id !== id)
      persistBooks(accountBooks)
      return { accountBooks }
    })
  },
  
  getAccountBookStats: (id) => {
    const book = get().accountBooks.find(b => b.id === id)
    if (!book) return null
    
    const records = useRecordStore.getState().getRecordsByAccountBook(id)
    
    const totalIncome = records
      .filter(r => r.financeType === 'income')
      .reduce((sum, r) => sum + (r.amount || 0), 0)
    
    const totalExpense = records
      .filter(r => r.financeType === 'expense')
      .reduce((sum, r) => sum + (r.amount || 0), 0)
    
    // Calculate progress for savings goals
    let progress: number | undefined
    if (book.type === 'savings_pool' && book.targetAmount) {
      progress = (totalIncome / book.targetAmount) * 100
    }
    
    return {
      ...book,
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      transactionCount: records.length,
      progress
    }
  },
  
  getAccountBooksWithStats: () => {
    return get().accountBooks
      .map(book => get().getAccountBookStats(book.id))
      .filter((stats): stats is AccountBookWithStats => stats !== null)
  },
  
  getAccountBooksByType: (type) => {
    return get().accountBooks.filter(b => b.type === type)
  },
  
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error })
}))
