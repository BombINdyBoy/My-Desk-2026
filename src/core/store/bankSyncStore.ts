// Bank Sync Store
// Manages bank account connections, SMS parsing, and CSV import

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import {
  BankAccount,
  WalletAccount,
  SyncedTransaction,
  BankSyncLog,
  WalletType,
  SyncStatus,
  parseSMSMessage,
  parseCSVTransactions,
} from '../types/bankSync'

interface BankSyncState {
  // Bank accounts
  bankAccounts: BankAccount[]
  walletAccounts: WalletAccount[]
  
  // Synced transactions
  syncedTransactions: SyncedTransaction[]
  
  // Sync logs
  syncLogs: BankSyncLog[]
  
  // Actions: Bank Accounts
  addBankAccount: (account: Omit<BankAccount, 'id' | 'createdAt' | 'updatedAt'>) => string
  updateBankAccount: (id: string, updates: Partial<BankAccount>) => void
  removeBankAccount: (id: string) => void
  
  // Actions: Wallet Accounts
  addWalletAccount: (wallet: Omit<WalletAccount, 'id' | 'createdAt' | 'updatedAt'>) => string
  updateWalletAccount: (id: string, updates: Partial<WalletAccount>) => void
  removeWalletAccount: (id: string) => void
  
  // Actions: SMS Parsing
  parseAndStoreSMS: (
    bankAccountId: string,
    smsMessage: string
  ) => SyncedTransaction | null
  
  // Actions: CSV Import
  importCSVData: (
    bankAccountId: string,
    csvContent: string
  ) => SyncedTransaction[]
  
  // Actions: Transaction Management
  confirmTransaction: (transactionId: string) => void
  rejectTransaction: (transactionId: string) => void
  matchToPersonalAccount: (
    transactionId: string,
    personalAccountId: string,
    subAccountId: string
  ) => void
  
  // Actions: Sync Management
  toggleSync: (bankAccountId: string, enabled: boolean) => void
  updateSyncStatus: (bankAccountId: string, status: SyncStatus, error?: string) => void
  
  // Queries
  getPendingTransactions: () => SyncedTransaction[]
  getTransactionsForAccount: (bankAccountId: string) => SyncedTransaction[]
  getUnmatchedTransactions: () => SyncedTransaction[]
  
  // Helpers
  generateId: () => string
}

export const useBankSyncStore = create<BankSyncState>()(
  persist(
    (set, get) => ({
      bankAccounts: [],
      walletAccounts: [],
      syncedTransactions: [],
      syncLogs: [],
      
      // Bank Account Actions
      addBankAccount: (account) => {
        const id = `bank_${uuidv4()}`
        const now = new Date().toISOString()
        
        set((state) => ({
          bankAccounts: [
            ...state.bankAccounts,
            {
              ...account,
              id,
              createdAt: now,
              updatedAt: now,
            }
          ]
        }))
        
        return id
      },
      
      updateBankAccount: (id, updates) => {
        set((state) => ({
          bankAccounts: state.bankAccounts.map(acc =>
            acc.id === id
              ? { ...acc, ...updates, updatedAt: new Date().toISOString() }
              : acc
          )
        }))
      },
      
      removeBankAccount: (id) => {
        set((state) => ({
          bankAccounts: state.bankAccounts.filter(acc => acc.id !== id),
          syncedTransactions: state.syncedTransactions.filter(
            tx => tx.bankAccountId !== id
          )
        }))
      },
      
      // Wallet Account Actions
      addWalletAccount: (wallet) => {
        const id = `wallet_${uuidv4()}`
        const now = new Date().toISOString()
        
        set((state) => ({
          walletAccounts: [
            ...state.walletAccounts,
            {
              ...wallet,
              id,
              createdAt: now,
              updatedAt: now,
            }
          ]
        }))
        
        return id
      },
      
      updateWalletAccount: (id, updates) => {
        set((state) => ({
          walletAccounts: state.walletAccounts.map(w =>
            w.id === id
              ? { ...w, ...updates, updatedAt: new Date().toISOString() }
              : w
          )
        }))
      },
      
      removeWalletAccount: (id) => {
        set((state) => ({
          walletAccounts: state.walletAccounts.filter(w => w.id !== id),
          syncedTransactions: state.syncedTransactions.filter(
            tx => tx.walletAccountId !== id
          )
        }))
      },
      
      // SMS Parsing
      parseAndStoreSMS: (bankAccountId, smsMessage) => {
        const bankAccount = get().bankAccounts.find(a => a.id === bankAccountId)
        if (!bankAccount) return null
        
        const parsed = parseSMSMessage(smsMessage, bankAccount.bankId)
        if (!parsed) return null
        
        const now = new Date().toISOString()
        const transaction: SyncedTransaction = {
          id: `stx_${uuidv4()}`,
          bankAccountId,
          userId: bankAccount.userId,
          type: parsed.type,
          amount: parsed.amount,
          description: parsed.description,
          source: 'sms',
          rawMessage: smsMessage,
          parsedAt: now,
          transactionDate: parsed.date || now.split('T')[0],
          transactionTime: parsed.time,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
        }
        
        set((state) => ({
          syncedTransactions: [...state.syncedTransactions, transaction],
          bankAccounts: state.bankAccounts.map(acc =>
            acc.id === bankAccountId
              ? { ...acc, lastSyncAt: now, syncStatus: 'active' }
              : acc
          )
        }))
        
        return transaction
      },
      
      // CSV Import
      importCSVData: (bankAccountId, csvContent) => {
        const bankAccount = get().bankAccounts.find(a => a.id === bankAccountId)
        if (!bankAccount) return []
        
        const parsed = parseCSVTransactions(csvContent, bankAccount.bankId)
        const now = new Date().toISOString()
        
        const transactions: SyncedTransaction[] = parsed.map(p => ({
          id: `stx_${uuidv4()}`,
          bankAccountId,
          userId: bankAccount.userId,
          type: p.type,
          amount: p.amount,
          description: p.description,
          reference: p.reference,
          source: 'csv',
          parsedAt: now,
          transactionDate: p.date,
          transactionTime: p.time,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
        }))
        
        set((state) => ({
          syncedTransactions: [...state.syncedTransactions, ...transactions],
          bankAccounts: state.bankAccounts.map(acc =>
            acc.id === bankAccountId
              ? { ...acc, lastSyncAt: now, syncStatus: 'active' }
              : acc
          )
        }))
        
        return transactions
      },
      
      // Transaction Management
      confirmTransaction: (transactionId) => {
        set((state) => ({
          syncedTransactions: state.syncedTransactions.map(tx =>
            tx.id === transactionId
              ? { ...tx, status: 'confirmed', confirmedAt: new Date().toISOString() }
              : tx
          )
        }))
      },
      
      rejectTransaction: (transactionId) => {
        set((state) => ({
          syncedTransactions: state.syncedTransactions.map(tx =>
            tx.id === transactionId
              ? { ...tx, status: 'rejected' }
              : tx
          )
        }))
      },
      
      matchToPersonalAccount: (transactionId, personalAccountId, subAccountId) => {
        set((state) => ({
          syncedTransactions: state.syncedTransactions.map(tx =>
            tx.id === transactionId
              ? {
                  ...tx,
                  matchedPersonalAccountId: personalAccountId,
                  matchedSubAccountId: subAccountId,
                  status: 'confirmed',
                  confirmedAt: new Date().toISOString(),
                }
              : tx
          )
        }))
      },
      
      // Sync Management
      toggleSync: (bankAccountId, enabled) => {
        set((state) => ({
          bankAccounts: state.bankAccounts.map(acc =>
            acc.id === bankAccountId
              ? { ...acc, syncEnabled: enabled, syncStatus: enabled ? 'active' : 'paused' }
              : acc
          )
        }))
      },
      
      updateSyncStatus: (bankAccountId, status, error) => {
        set((state) => ({
          bankAccounts: state.bankAccounts.map(acc =>
            acc.id === bankAccountId
              ? { ...acc, syncStatus: status }
              : acc
          )
        }))
      },
      
      // Queries
      getPendingTransactions: () => {
        return get().syncedTransactions.filter(tx => tx.status === 'pending')
      },
      
      getTransactionsForAccount: (bankAccountId) => {
        return get().syncedTransactions.filter(tx => tx.bankAccountId === bankAccountId)
      },
      
      getUnmatchedTransactions: () => {
        return get().syncedTransactions.filter(
          tx => tx.status === 'pending' && !tx.matchedPersonalAccountId
        )
      },
      
      // Helpers
      generateId: () => uuidv4(),
    }),
    {
      name: 'mydesk-bank-sync',
    }
  )
)
