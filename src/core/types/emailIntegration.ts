// ========== Email Integration Types ==========

export type EmailProvider = 'gmail' | 'outlook' | 'yahoo' | 'custom_imap'

export type EmailStatus = 'unread' | 'read' | 'archived' | 'deleted' | 'flagged'

export type PlanPriority = 'low' | 'medium' | 'high' | 'urgent'

export type PlanStatus = 'todo' | 'in_progress' | 'completed' | 'cancelled'

export interface EmailAccount {
  id: string
  userId: string
  provider: EmailProvider
  email: string
  displayName: string
  
  // OAuth credentials (encrypted in storage)
  accessToken?: string
  refreshToken?: string
  expiresAt?: string
  
  // Settings
  syncEnabled: boolean
  syncInterval: number  // minutes
  lastSyncAt?: string
  
  // Filters
  autoCreatePlan: boolean
  autoParseAttachments: boolean
  ignoredSenders: string[]
  
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface EmailMessage {
  id: string
  accountId: string
  messageId: string  // Gmail/Outlook message ID
  
  // Content
  from: string
  fromName?: string
  to: string[]
  cc?: string[]
  subject: string
  body: string
  bodyPreview: string
  
  // Metadata
  receivedAt: string
  readAt?: string
  status: EmailStatus
  isStarred: boolean
  
  // Attachments
  hasAttachments: boolean
  attachments?: EmailAttachment[]
  
  // Plan integration
  planId?: string
  planCreated: boolean
  parsedContent?: ParsedEmailContent
  
  createdAt: string
  updatedAt: string
}

export interface EmailAttachment {
  id: string
  filename: string
  mimeType: string
  size: number
  downloadUrl?: string
  isInline: boolean
}

export interface ParsedEmailContent {
  // Extracted data
  actionItems: string[]
  deadlines: string[]
  contacts: string[]
  amounts: number[]
  
  // Classification
  category: 'meeting' | 'task' | 'invoice' | 'notification' | 'personal' | 'other'
  priority: PlanPriority
  
  // Suggested plan
  suggestedTitle?: string
  suggestedDeadline?: string
  suggestedDescription?: string
}

export interface EmailPlan {
  id: string
  accountId: string
  emailId?: string
  
  // Plan content
  title: string
  description?: string
  priority: PlanPriority
  status: PlanStatus
  
  // Dates
  dueDate?: string
  startDate?: string
  completedAt?: string
  
  // Assignment
  assignedTo?: string
  createdBy: string
  
  // Email integration
  replyToEmail: boolean
  sendUpdates: boolean
  lastEmailSentAt?: string
  
  // Tracking
  progress: number
  subtasks?: PlanSubtask[]
  
  // Relations
  relatedRecordId?: string
  relatedAccountBookId?: string
  
  createdAt: string
  updatedAt: string
}

export interface PlanSubtask {
  id: string
  planId: string
  title: string
  completed: boolean
  completedAt?: string
  assignedTo?: string
}

// Email Sync State
export interface EmailSyncState {
  accountId: string
  lastSyncAt: string
  lastMessageId?: string
  syncStatus: 'idle' | 'syncing' | 'error'
  errorMessage?: string
  messagesSynced: number
}

// Helper: Email Status Labels
export const EMAIL_STATUS_LABELS: Record<EmailStatus, { label: string; icon: string; color: string }> = {
  unread: { label: 'ยังไม่อ่าน', icon: '📩', color: '#3b82f6' },
  read: { label: 'อ่านแล้ว', icon: '📧', color: '#64748b' },
  archived: { label: 'เก็บถาวร', icon: '📦', color: '#8b5cf6' },
  deleted: { label: 'ลบแล้ว', icon: '🗑️', color: '#ef4444' },
  flagged: { label: 'ติดดาว', icon: '⭐', color: '#f59e0b' },
}

// Helper: Plan Priority Labels
export const PLAN_PRIORITY_LABELS: Record<PlanPriority, { label: string; icon: string; color: string }> = {
  low: { label: 'ต่ำ', icon: '🟢', color: '#10b981' },
  medium: { label: 'ปานกลาง', icon: '🟡', color: '#f59e0b' },
  high: { label: 'สูง', icon: '🟠', color: '#f97316' },
  urgent: { label: 'เร่งด่วน', icon: '🔴', color: '#ef4444' },
}

// Helper: Plan Status Labels
export const PLAN_STATUS_LABELS: Record<PlanStatus, { label: string; icon: string; color: string }> = {
  todo: { label: 'รอดำเนินการ', icon: '📋', color: '#64748b' },
  in_progress: { label: 'กำลังดำเนินการ', icon: '🔄', color: '#3b82f6' },
  completed: { label: 'เสร็จสิ้น', icon: '✅', color: '#10b981' },
  cancelled: { label: 'ยกเลิก', icon: '❌', color: '#ef4444' },
}

// Helper: Provider Labels
export const EMAIL_PROVIDER_LABELS: Record<EmailProvider, { label: string; icon: string; color: string }> = {
  gmail: { label: 'Gmail', icon: '📧', color: '#ea4335' },
  outlook: { label: 'Outlook', icon: '📨', color: '#0078d4' },
  yahoo: { label: 'Yahoo Mail', icon: '📬', color: '#6001d2' },
  custom_imap: { label: 'IMAP', icon: '📮', color: '#64748b' },
}

// Helper: Create plan from email
export function createPlanFromEmail(
  email: EmailMessage,
  parsed: ParsedEmailContent,
  createdBy: string
): Omit<EmailPlan, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    accountId: email.accountId,
    emailId: email.id,
    title: parsed.suggestedTitle || email.subject,
    description: parsed.suggestedDescription || email.bodyPreview,
    priority: parsed.priority,
    status: 'todo',
    dueDate: parsed.suggestedDeadline,
    createdBy,
    replyToEmail: true,
    sendUpdates: true,
    progress: 0,
    subtasks: parsed.actionItems.map((item, idx) => ({
      id: `subtask_${idx}`,
      planId: '',  // Will be set after creation
      title: item,
      completed: false,
    })),
  }
}

// Helper: Format email preview
export function formatEmailPreview(email: EmailMessage, maxLength: number = 100): string {
  const preview = email.bodyPreview || email.body
  return preview.length > maxLength ? preview.substring(0, maxLength) + '...' : preview
}

// Helper: Get time ago string
export function getTimeAgo(dateString: string): string {
  const now = new Date()
  const date = new Date(dateString)
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'เมื่อสักครู่'
  if (diffMins < 60) return `${diffMins} นาทีที่แล้ว`
  if (diffHours < 24) return `${diffHours} ชั่วโมงที่แล้ว`
  if (diffDays < 7) return `${diffDays} วันที่แล้ว`
  return date.toLocaleDateString('th-TH')
}
