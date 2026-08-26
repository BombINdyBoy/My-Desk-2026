import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import { loadFromStorage, saveToStorage, removeFromStorage } from './storage'

export type SocialProvider = 'google' | 'line' | 'facebook' | 'tiktok'

export interface User {
  id: string
  provider: SocialProvider
  providerId: string
  name: string
  email?: string
  avatar?: string
  accessToken?: string
  createdAt: string
  profileId?: string
}

interface AuthState {
  loginOffline: () => Promise<void>
  user: User | null
  isLoading: boolean
  error: string | null
  
  // Actions
  loginWithProvider: (provider: SocialProvider) => Promise<void>
  logout: () => Promise<void>
  loadUser: () => Promise<void>
  setUser: (user: User | null) => void
  bindProfile: (profileId: string) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

function withBoundProfile(user: User | null): User | null {
  if (!user) return null
  return {
    ...user,
    profileId: user.profileId || loadFromStorage<string | undefined>(`auth:profile:${user.id}`, undefined),
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: withBoundProfile(loadFromStorage<User | null>('auth:user', null)),
  isLoading: false,
  error: null,
  
  loginOffline: async () => {
    const offlineUser: User = {
      id: uuidv4(),
      provider: 'google' as SocialProvider,
      providerId: 'offline-123',
      name: 'Offline User',
      email: undefined,
      avatar: undefined,
      createdAt: new Date().toISOString()
    }
    saveToStorage('auth:user', offlineUser)
    set({ user: offlineUser, isLoading: false })
  },

  loginWithProvider: async (provider: SocialProvider) => {
    set({ isLoading: true, error: null })
    
    try {
      if (window.electronAPI?.auth) {
        const user = await window.electronAPI.auth.loginWithProvider(provider)
        if (user) {
          const boundUser = withBoundProfile(user)
          saveToStorage('auth:user', boundUser)
          set({ user: boundUser, isLoading: false })
        } else {
          set({ isLoading: false, error: 'เข้าสู่ระบบไม่สำเร็จ' })
        }
      } else {
        // Fallback for web/dev mode - create mock user
        const mockUser: User = {
          id: uuidv4(),
          provider,
          providerId: `mock-${provider}-123`,
          name: getProviderDefaultName(provider),
          email: `user@${provider}.com`,
          avatar: undefined,
          createdAt: new Date().toISOString()
        }
        saveToStorage('auth:user', mockUser)
        set({ user: mockUser, isLoading: false })
      }
    } catch (error: any) {
      console.error('Login error:', error)
      set({ isLoading: false, error: error.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ' })
    }
  },
  
  logout: async () => {
    try {
      if (window.electronAPI?.auth) {
        await window.electronAPI.auth.logout()
      }
      removeFromStorage('auth:user')
      set({ user: null })
    } catch (error) {
      console.error('Logout error:', error)
    }
  },
  
  loadUser: async () => {
    set({ isLoading: true })
    try {
      if (window.electronAPI?.auth) {
        const user = await window.electronAPI.auth.getUser()
        const boundUser = withBoundProfile(user)
        if (boundUser) saveToStorage('auth:user', boundUser)
        set({ user: boundUser, isLoading: false })
      } else {
        // Already loaded from localStorage in creator
        set({ isLoading: false })
      }
    } catch (error) {
      set({ isLoading: false })
    }
  },
  
  setUser: (user) => {
    if (user) {
      saveToStorage('auth:user', user)
    } else {
      removeFromStorage('auth:user')
    }
    set({ user })
  },
  bindProfile: (profileId) => {
    const currentUser = get().user
    if (!currentUser) return
    saveToStorage(`auth:profile:${currentUser.id}`, profileId)
    const user = { ...currentUser, profileId }
    saveToStorage('auth:user', user)
    set({ user })
  },
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error })
}))

function getProviderDefaultName(provider: SocialProvider): string {
  switch (provider) {
    case 'google': return 'ธนวัฒน์'
    case 'line': return 'ปรางฤทัย'
    case 'facebook': return 'Facebook User'
    case 'tiktok': return 'TikTok User'
    default: return 'User'
  }
}
