import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import { CustomCategory } from '../types/record'
import { loadFromStorage, saveToStorage } from './storage'

interface CustomCategoryState {
  categories: CustomCategory[]
  setCategories: (categories: CustomCategory[]) => void
  addCategory: (data: Omit<CustomCategory, 'id' | 'createdAt' | 'updatedAt'>) => Promise<CustomCategory>
  updateCategory: (id: string, updates: Partial<CustomCategory>) => Promise<void>
  deleteCategory: (id: string) => Promise<void>
}

function persist(categories: CustomCategory[]) {
  if (!window.electronAPI) saveToStorage('customCategories', categories)
}

export const useCustomCategoryStore = create<CustomCategoryState>((set) => ({
  categories: loadFromStorage<CustomCategory[]>('customCategories', []),
  setCategories: (categories) => { set({ categories }); persist(categories) },
  addCategory: async (data) => {
    const now = new Date().toISOString()
    const category = { ...data, id: uuidv4(), createdAt: now, updatedAt: now }
    if (window.electronAPI?.customCategories) await window.electronAPI.customCategories.create(category)
    set(state => { const categories = [category, ...state.categories]; persist(categories); return { categories } })
    return category
  },
  updateCategory: async (id, updates) => {
    if (window.electronAPI?.customCategories) await window.electronAPI.customCategories.update(id, updates)
    set(state => { const categories = state.categories.map(item => item.id === id ? { ...item, ...updates } : item); persist(categories); return { categories } })
  },
  deleteCategory: async (id) => {
    if (window.electronAPI?.customCategories) await window.electronAPI.customCategories.delete(id)
    set(state => { const categories = state.categories.filter(item => item.id !== id); persist(categories); return { categories } })
  },
}))
