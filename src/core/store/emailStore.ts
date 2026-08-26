// Email Integration Store
// Manages email accounts, messages, and plan creation

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import {
  EmailAccount,
  EmailMessage,
  EmailPlan,
  EmailSyncState,
  ParsedEmailContent,
  EmailProvider,
  PlanStatus,
  PlanPriority,
  createPlanFromEmail,
} from '../types/emailIntegration'

interface EmailState {
  // Email accounts
  emailAccounts: EmailAccount[]
  
  // Messages
  messages: EmailMessage[]
  selectedMessageId: string | null
  
  // Plans
  plans: EmailPlan[]
  selectedPlanId: string | null
  
  // Sync states
  syncStates: EmailSyncState[]
  
  // Actions: Email Accounts
  addEmailAccount: (account: Omit<EmailAccount, 'id' | 'createdAt' | 'updatedAt'>) => string
  updateEmailAccount: (id: string, updates: Partial<EmailAccount>) => void
  removeEmailAccount: (id: string) => void
  
  // Actions: Messages
  addMessage: (message: Omit<EmailMessage, 'id' | 'createdAt' | 'updatedAt'>) => string
  updateMessage: (id: string, updates: Partial<EmailMessage>) => void
  markAsRead: (id: string) => void
  archiveMessage: (id: string) => void
  deleteMessage: (id: string) => void
  starMessage: (id: string) => void
  
  // Actions: Plans
  createPlanFromEmailMessage: (
    emailId: string,
    parsedContent: ParsedEmailContent,
    createdBy: string
  ) => string
  updatePlan: (id: string, updates: Partial<EmailPlan>) => void
  updatePlanStatus: (id: string, status: PlanStatus) => void
  completePlan: (id: string) => void
  deletePlan: (id: string) => void
  
  // Actions: Sync
  updateSyncState: (accountId: string, updates: Partial<EmailSyncState>) => void
  
  // Actions: Selection
  selectMessage: (id: string | null) => void
  selectPlan: (id: string | null) => void
  
  // Queries
  getUnreadCount: (accountId?: string) => number
  getMessagesByAccount: (accountId: string) => EmailMessage[]
  getPlansByStatus: (status: PlanStatus) => EmailPlan[]
  getActivePlans: () => EmailPlan[]
  
  // Helpers
  generateId: () => string
}

export const useEmailStore = create<EmailState>()(
  persist(
    (set, get) => ({
      emailAccounts: [],
      messages: [],
      selectedMessageId: null,
      plans: [],
      selectedPlanId: null,
      syncStates: [],
      
      // Email Account Actions
      addEmailAccount: (account) => {
        const id = `emailacc_${uuidv4()}`
        const now = new Date().toISOString()
        
        set((state) => ({
          emailAccounts: [
            ...state.emailAccounts,
            {
              ...account,
              id,
              createdAt: now,
              updatedAt: now,
            }
          ],
          syncStates: [
            ...state.syncStates,
            {
              accountId: id,
              lastSyncAt: now,
              syncStatus: 'idle',
              messagesSynced: 0,
            }
          ]
        }))
        
        return id
      },
      
      updateEmailAccount: (id, updates) => {
        set((state) => ({
          emailAccounts: state.emailAccounts.map(acc =>
            acc.id === id
              ? { ...acc, ...updates, updatedAt: new Date().toISOString() }
              : acc
          )
        }))
      },
      
      removeEmailAccount: (id) => {
        set((state) => ({
          emailAccounts: state.emailAccounts.filter(acc => acc.id !== id),
          messages: state.messages.filter(msg => msg.accountId !== id),
          syncStates: state.syncStates.filter(s => s.accountId !== id),
        }))
      },
      
      // Message Actions
      addMessage: (message) => {
        const id = `emailmsg_${uuidv4()}`
        const now = new Date().toISOString()
        
        set((state) => ({
          messages: [
            ...state.messages,
            {
              ...message,
              id,
              createdAt: now,
              updatedAt: now,
            }
          ]
        }))
        
        return id
      },
      
      updateMessage: (id, updates) => {
        set((state) => ({
          messages: state.messages.map(msg =>
            msg.id === id
              ? { ...msg, ...updates, updatedAt: new Date().toISOString() }
              : msg
          )
        }))
      },
      
      markAsRead: (id) => {
        set((state) => ({
          messages: state.messages.map(msg =>
            msg.id === id
              ? { ...msg, status: 'read', readAt: new Date().toISOString() }
              : msg
          )
        }))
      },
      
      archiveMessage: (id) => {
        set((state) => ({
          messages: state.messages.map(msg =>
            msg.id === id
              ? { ...msg, status: 'archived' }
              : msg
          )
        }))
      },
      
      deleteMessage: (id) => {
        set((state) => ({
          messages: state.messages.filter(msg => msg.id !== id)
        }))
      },
      
      starMessage: (id) => {
        set((state) => ({
          messages: state.messages.map(msg =>
            msg.id === id
              ? { ...msg, isStarred: !msg.isStarred }
              : msg
          )
        }))
      },
      
      // Plan Actions
      createPlanFromEmailMessage: (emailId, parsedContent, createdBy) => {
        const email = get().messages.find(m => m.id === emailId)
        if (!email) return ''
        
        const planData = createPlanFromEmail(email, parsedContent, createdBy)
        const id = `plan_${uuidv4()}`
        const now = new Date().toISOString()
        
        set((state) => ({
          plans: [
            ...state.plans,
            {
              ...planData,
              id,
              createdAt: now,
              updatedAt: now,
            }
          ],
          messages: state.messages.map(msg =>
            msg.id === emailId
              ? { ...msg, planId: id, planCreated: true }
              : msg
          )
        }))
        
        return id
      },
      
      updatePlan: (id, updates) => {
        set((state) => ({
          plans: state.plans.map(plan =>
            plan.id === id
              ? { ...plan, ...updates, updatedAt: new Date().toISOString() }
              : plan
          )
        }))
      },
      
      updatePlanStatus: (id, status) => {
        set((state) => ({
          plans: state.plans.map(plan =>
            plan.id === id
              ? {
                  ...plan,
                  status,
                  completedAt: status === 'completed' ? new Date().toISOString() : plan.completedAt,
                  updatedAt: new Date().toISOString(),
                }
              : plan
          )
        }))
      },
      
      completePlan: (id) => {
        set((state) => ({
          plans: state.plans.map(plan =>
            plan.id === id
              ? {
                  ...plan,
                  status: 'completed',
                  progress: 100,
                  completedAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                }
              : plan
          )
        }))
      },
      
      deletePlan: (id) => {
        set((state) => ({
          plans: state.plans.filter(plan => plan.id !== id)
        }))
      },
      
      // Sync Actions
      updateSyncState: (accountId, updates) => {
        set((state) => ({
          syncStates: state.syncStates.map(s =>
            s.accountId === accountId
              ? { ...s, ...updates }
              : s
          )
        }))
      },
      
      // Selection
      selectMessage: (id) => {
        set({ selectedMessageId: id })
      },
      
      selectPlan: (id) => {
        set({ selectedPlanId: id })
      },
      
      // Queries
      getUnreadCount: (accountId) => {
        const messages = get().messages
        if (accountId) {
          return messages.filter(m => m.accountId === accountId && m.status === 'unread').length
        }
        return messages.filter(m => m.status === 'unread').length
      },
      
      getMessagesByAccount: (accountId) => {
        return get().messages
          .filter(m => m.accountId === accountId)
          .sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime())
      },
      
      getPlansByStatus: (status) => {
        return get().plans.filter(p => p.status === status)
      },
      
      getActivePlans: () => {
        return get().plans.filter(p => p.status === 'todo' || p.status === 'in_progress')
      },
      
      // Helpers
      generateId: () => uuidv4(),
    }),
    {
      name: 'mydesk-email-integration',
    }
  )
)
