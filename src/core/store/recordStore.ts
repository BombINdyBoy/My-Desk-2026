import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import { Record, RecordCategory, RecordWithComputed } from '../types/record'
import { loadFromStorage, saveToStorage } from './storage'

interface RecordState {
  records: Record[]
  selectedRecords: string[]
  isLoading: boolean
  error: string | null
  
  // Actions
  setRecords: (records: Record[]) => void
  addRecord: (record: Omit<Record, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Record>
  updateRecord: (id: string, updates: Partial<Record>) => Promise<void>
  deleteRecord: (id: string) => Promise<void>
  deleteMultipleRecords: (ids: string[]) => Promise<void>
  
  // Selection
  selectRecord: (id: string) => void
  selectMultipleRecords: (ids: string[]) => void
  clearSelection: () => void
  toggleRecordSelection: (id: string) => void
  
  // Filters
  getRecordsByCategory: (category: RecordCategory) => Record[]
  getRecordsByDateRange: (start: string, end: string) => Record[]
  getRecordsByAccountBook: (accountBookId: string) => Record[]
  searchRecords: (query: string) => Record[]
  
  // Computed
  getRecordWithComputed: (record: Record) => RecordWithComputed
  getMultiFunctionRecords: () => RecordWithComputed[]
  
  // Loading
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

// Helper to add computed properties
function addComputedProperties(record: Record): RecordWithComputed {
  const hasFinance = record.amount !== undefined && record.financeType !== undefined
  const hasCalendar = record.startDate !== undefined && record.endDate !== undefined
  const hasPlan = record.progress !== undefined || record.milestones !== undefined || record.targetValue !== undefined || record.challengeType !== undefined || record.modules?.includes('goal') === true
  const hasReminder = record.reminderTime !== undefined
  const hasNote = record.content !== undefined
  
  const functionCount = [hasFinance || record.modules?.includes('finance'), hasCalendar || record.modules?.includes('event'), hasPlan, hasReminder || record.modules?.includes('reminder'), hasNote || record.modules?.includes('note')].filter(Boolean).length
  
  return {
    ...record,
    hasFinance,
    hasCalendar,
    hasPlan,
    hasReminder,
    hasNote,
    isMultiFunction: functionCount > 1
  }
}

// Persist helper — saves to localStorage when Electron is not available
function persistRecords(records: Record[]) {
  if (!window.electronAPI) {
    saveToStorage('records', records)
  }
}

export const useRecordStore = create<RecordState>((set, get) => ({
  records: loadFromStorage<Record[]>('records', []),
  selectedRecords: [],
  isLoading: false,
  error: null,
  
  setRecords: (records) => {
    set({ records })
    persistRecords(records)
  },
  
  addRecord: async (recordData) => {
    const now = new Date().toISOString()
    const newRecord: Record = {
      ...recordData,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now
    }
    
    // Save to database via IPC
    if (window.electronAPI) {
      await window.electronAPI.records.create(newRecord)
    }
    
    set((state) => {
      const records = [newRecord, ...state.records]
      persistRecords(records)
      return { records }
    })
    return newRecord
  },
  
  updateRecord: async (id, updates) => {
    const now = new Date().toISOString()
    const updatedData = { ...updates, updatedAt: now }
    
    // Update in database via IPC
    if (window.electronAPI) {
      await window.electronAPI.records.update(id, updatedData)
    }
    
    set((state) => {
      const records = state.records.map(r => 
        r.id === id ? { ...r, ...updatedData } : r
      )
      persistRecords(records)
      return { records }
    })
  },
  
  deleteRecord: async (id) => {
    // Delete from database via IPC
    if (window.electronAPI) {
      await window.electronAPI.records.delete(id)
    }
    
    set((state) => {
      const records = state.records.filter(r => r.id !== id)
      const selectedRecords = state.selectedRecords.filter(rid => rid !== id)
      persistRecords(records)
      return { records, selectedRecords }
    })
  },
  
  deleteMultipleRecords: async (ids) => {
    // Delete from database via IPC
    if (window.electronAPI) {
      await window.electronAPI.records.deleteMultiple(ids)
    }
    
    set((state) => {
      const records = state.records.filter(r => !ids.includes(r.id))
      persistRecords(records)
      return { records, selectedRecords: [] }
    })
  },
  
  selectRecord: (id) => {
    set({ selectedRecords: [id] })
  },
  
  selectMultipleRecords: (ids) => {
    set({ selectedRecords: ids })
  },
  
  clearSelection: () => {
    set({ selectedRecords: [] })
  },
  
  toggleRecordSelection: (id) => {
    set((state) => {
      const isSelected = state.selectedRecords.includes(id)
      return {
        selectedRecords: isSelected
          ? state.selectedRecords.filter(rid => rid !== id)
          : [...state.selectedRecords, id]
      }
    })
  },
  
  getRecordsByCategory: (category) => {
    return get().records.filter(r => r.category === category)
  },
  
  getRecordsByDateRange: (start, end) => {
    return get().records.filter(r => {
      if (!r.startDate || !r.endDate) return false
      return r.startDate <= end && r.endDate >= start
    })
  },
  
  getRecordsByAccountBook: (accountBookId) => {
    return get().records.filter(r => r.accountBookId === accountBookId)
  },
  
  searchRecords: (query) => {
    const lowerQuery = query.toLowerCase()
    return get().records.filter(r => 
      r.title.toLowerCase().includes(lowerQuery) ||
      r.description?.toLowerCase().includes(lowerQuery) ||
      r.content?.toLowerCase().includes(lowerQuery)
    )
  },
  
  getRecordWithComputed: (record) => {
    return addComputedProperties(record)
  },
  
  getMultiFunctionRecords: () => {
    return get().records.map(addComputedProperties).filter(r => r.isMultiFunction)
  },
  
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error })
}))
