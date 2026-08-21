import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import { ChallengeEntry } from '../types/record'
import { loadFromStorage, saveToStorage } from './storage'

interface ChallengeState {
  entries: ChallengeEntry[]
  setEntries: (entries: ChallengeEntry[]) => void
  upsertEntry: (entry: Omit<ChallengeEntry, 'id' | 'createdAt' | 'updatedAt'>) => Promise<ChallengeEntry>
  deleteEntry: (id: string) => Promise<void>
  getEntriesForEvent: (eventId: string) => ChallengeEntry[]
}

function persist(entries: ChallengeEntry[]) {
  if (!window.electronAPI) saveToStorage('challengeEntries', entries)
}

export const useChallengeStore = create<ChallengeState>((set, get) => ({
  entries: loadFromStorage<ChallengeEntry[]>('challengeEntries', []),
  setEntries: (entries) => { set({ entries }); persist(entries) },
  upsertEntry: async (data) => {
    const existing = get().entries.find(e => e.eventId === data.eventId && e.userId === data.userId && e.entryDate === data.entryDate)
    const now = new Date().toISOString()
    const entry: ChallengeEntry = {
      ...data,
      id: existing?.id || uuidv4(),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    }
    if (window.electronAPI?.challengeEntries) await window.electronAPI.challengeEntries.upsert(entry)
    set(state => {
      const entries = existing ? state.entries.map(item => item.id === entry.id ? entry : item) : [entry, ...state.entries]
      persist(entries)
      return { entries }
    })
    return entry
  },
  deleteEntry: async (id) => {
    if (window.electronAPI?.challengeEntries) await window.electronAPI.challengeEntries.delete(id)
    set(state => {
      const entries = state.entries.filter(entry => entry.id !== id)
      persist(entries)
      return { entries }
    })
  },
  getEntriesForEvent: (eventId) => get().entries.filter(entry => entry.eventId === eventId),
}))
