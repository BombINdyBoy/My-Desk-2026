import { create } from 'zustand'
import { loadFromStorage, saveToStorage } from './storage'

export interface User {
  id: string
  name: string
  color: string
  avatar: string
}

const DEFAULT_USERS: User[] = [
  { id: 'user1', name: 'ผม', color: '#6c5ce7', avatar: '👤' },
  { id: 'user2', name: 'แฟน', color: '#fd79a8', avatar: '👩' },
]

interface UserState {
  users: User[]
  addUser: (user: Omit<User, 'id'>) => void
  updateUser: (id: string, updates: Partial<User>) => void
  removeUser: (id: string) => void
}

export const useUserStore = create<UserState>((set, get) => ({
  users: loadFromStorage<User[]>('users', DEFAULT_USERS),

  addUser: (userData) => {
    const newUser: User = {
      ...userData,
      id: 'user_' + Date.now(),
    }
    set((state) => {
      const users = [...state.users, newUser]
      saveToStorage('users', users)
      return { users }
    })
  },

  updateUser: (id, updates) => {
    set((state) => {
      const users = state.users.map(u => u.id === id ? { ...u, ...updates } : u)
      saveToStorage('users', users)
      return { users }
    })
  },

  removeUser: (id) => {
    set((state) => {
      const users = state.users.filter(u => u.id !== id)
      saveToStorage('users', users)
      return { users }
    })
  },
}))
