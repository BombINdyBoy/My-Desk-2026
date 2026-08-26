// ========== User Store ==========
// จัดการผู้ใช้หลายคนและหลายกลุ่ม

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { 
  UserProfile, 
  UserGroup, 
  UserSession,
  DEFAULT_USERS, 
  DEFAULT_GROUPS 
} from '../types/user'

interface UserState {
  // Data
  users: UserProfile[]
  groups: UserGroup[]
  currentSession: UserSession | null
  
  // Actions: Users
  addUser: (user: Omit<UserProfile, 'id' | 'createdAt'>) => string
  updateUser: (id: string, updates: Partial<UserProfile>) => void
  deleteUser: (id: string) => void
  
  // Actions: Groups
  addGroup: (group: Omit<UserGroup, 'id' | 'createdAt'>) => string
  updateGroup: (id: string, updates: Partial<UserGroup>) => void
  deleteGroup: (id: string) => void
  addMemberToGroup: (groupId: string, userId: string) => void
  removeMemberFromGroup: (groupId: string, userId: string) => void
  
  // Actions: Session
  switchUser: (userId: string, groupId: string) => void
  getCurrentUser: () => UserProfile | null
  getCurrentGroup: () => UserGroup | null
  
  // Helpers
  generateId: () => string
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      // Initialize with defaults
      users: DEFAULT_USERS,
      groups: DEFAULT_GROUPS,
      currentSession: {
        userId: 'user-thanawat',
        groupId: 'group-family',
        lastActive: new Date().toISOString(),
      },
      
      // User Actions
      addUser: (userData) => {
        const id = `user-${uuidv4()}`
        const now = new Date().toISOString()
        
        set((state) => ({
          users: [...state.users, { ...userData, id, createdAt: now }]
        }))
        
        return id
      },
      
      updateUser: (id, updates) => {
        set((state) => ({
          users: state.users.map(u => 
            u.id === id ? { ...u, ...updates } : u
          )
        }))
      },
      
      deleteUser: (id) => {
        set((state) => ({
          users: state.users.filter(u => u.id !== id),
          groups: state.groups.map(g => ({
            ...g,
            members: g.members.filter(m => m !== id)
          }))
        }))
      },
      
      // Group Actions
      addGroup: (groupData) => {
        const id = `group-${uuidv4()}`
        const now = new Date().toISOString()
        
        set((state) => ({
          groups: [...state.groups, { ...groupData, id, createdAt: now }]
        }))
        
        return id
      },
      
      updateGroup: (id, updates) => {
        set((state) => ({
          groups: state.groups.map(g => 
            g.id === id ? { ...g, ...updates } : g
          )
        }))
      },
      
      deleteGroup: (id) => {
        set((state) => ({
          groups: state.groups.filter(g => g.id !== id)
        }))
      },
      
      addMemberToGroup: (groupId, userId) => {
        set((state) => ({
          groups: state.groups.map(g => {
            if (g.id === groupId && !g.members.includes(userId)) {
              return { ...g, members: [...g.members, userId] }
            }
            return g
          })
        }))
      },
      
      removeMemberFromGroup: (groupId, userId) => {
        set((state) => ({
          groups: state.groups.map(g => {
            if (g.id === groupId) {
              return { ...g, members: g.members.filter(m => m !== userId) }
            }
            return g
          })
        }))
      },
      
      // Session Actions
      switchUser: (userId, groupId) => {
        set({
          currentSession: {
            userId,
            groupId,
            lastActive: new Date().toISOString(),
          }
        })
      },
      
      getCurrentUser: () => {
        const { users, currentSession } = get()
        if (!currentSession) return null
        return users.find(u => u.id === currentSession.userId) || null
      },
      
      getCurrentGroup: () => {
        const { groups, currentSession } = get()
        if (!currentSession) return null
        return groups.find(g => g.id === currentSession.groupId) || null
      },
      
      // Helpers
      generateId: () => uuidv4(),
    }),
    {
      name: 'mydesk-users',
    }
  )
)
