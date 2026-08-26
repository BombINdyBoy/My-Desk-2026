// ========== Permission System ==========
// Controls access to private and shared data

export type PermissionLevel = 'owner' | 'admin' | 'editor' | 'viewer'

export type DataScope = 'private' | 'shared' | 'public'

export type ResourceType =
  | 'account'          // Personal/Joint accounts
  | 'transaction'      // Financial transactions
  | 'record'           // Calendar records, notes, tasks
  | 'event'            // Events/challenges
  | 'email'            // Email integration
  | 'bank_sync'        // Bank sync data
  | 'settings'         // User settings
  | 'family_member'    // Family member data

export interface Permission {
  id: string
  resourceId: string
  resourceType: ResourceType
  userId: string
  level: PermissionLevel
  scope: DataScope
  
  // Granular permissions
  canView: boolean
  canEdit: boolean
  canDelete: boolean
  canShare: boolean
  canExport: boolean
  
  // For shared resources
  allowedUsers?: string[]
  
  // Restrictions
  restrictions?: PermissionRestriction[]
  
  createdAt: string
  updatedAt: string
  expiresAt?: string
}

export interface PermissionRestriction {
  type: 'amount_limit' | 'date_range' | 'category' | 'time'
  value: string | number
  description: string
}

// Default permissions per role
export const DEFAULT_PERMISSIONS: Record<PermissionLevel, Omit<Permission, 'id' | 'resourceId' | 'resourceType' | 'userId' | 'scope' | 'createdAt' | 'updatedAt'>> = {
  owner: {
    level: 'owner',
    canView: true,
    canEdit: true,
    canDelete: true,
    canShare: true,
    canExport: true,
  },
  admin: {
    level: 'admin',
    canView: true,
    canEdit: true,
    canDelete: true,
    canShare: true,
    canExport: true,
  },
  editor: {
    level: 'editor',
    canView: true,
    canEdit: true,
    canDelete: false,
    canShare: false,
    canExport: true,
  },
  viewer: {
    level: 'viewer',
    canView: true,
    canEdit: false,
    canDelete: false,
    canShare: false,
    canExport: false,
  },
}

// Permission Labels
export const PERMISSION_LABELS: Record<PermissionLevel, { label: string; icon: string; color: string; description: string }> = {
  owner: {
    label: 'เจ้าของ',
    icon: '👑',
    color: '#f59e0b',
    description: 'สิทธิ์เต็ม — จัดการทุกอย่างได้',
  },
  admin: {
    label: 'ผู้ดูแล',
    icon: '🛡️',
    color: '#8b5cf6',
    description: 'จัดการข้อมูลและแบ่งปันได้',
  },
  editor: {
    label: 'แก้ไข',
    icon: '✏️',
    color: '#3b82f6',
    description: 'แก้ไขข้อมูลได้ แต่ลบไม่ได้',
  },
  viewer: {
    label: 'ดูเท่านั้น',
    icon: '👁️',
    color: '#64748b',
    description: 'ดูข้อมูลได้เท่านั้น',
  },
}

// Data Visibility
export interface DataVisibility {
  resourceId: string
  resourceType: ResourceType
  scope: DataScope
  allowedUsers: string[]  // User IDs that can access
  isEncrypted: boolean
  sharedAt?: string
  sharedBy?: string
}

// Helper: Check if user has permission
export function hasPermission(
  permissions: Permission[],
  resourceId: string,
  userId: string,
  requiredLevel: 'view' | 'edit' | 'delete' | 'share' | 'export'
): boolean {
  const permission = permissions.find(
    p => p.resourceId === resourceId && p.userId === userId
  )
  
  if (!permission) return false
  if (permission.expiresAt && new Date(permission.expiresAt) < new Date()) return false
  
  switch (requiredLevel) {
    case 'view': return permission.canView
    case 'edit': return permission.canEdit
    case 'delete': return permission.canDelete
    case 'share': return permission.canShare
    case 'export': return permission.canExport
    default: return false
  }
}

// Helper: Get user's permission level for a resource
export function getUserPermissionLevel(
  permissions: Permission[],
  resourceId: string,
  userId: string
): PermissionLevel | null {
  const permission = permissions.find(
    p => p.resourceId === resourceId && p.userId === userId
  )
  return permission?.level || null
}

// Helper: Filter data by visibility
export function filterByVisibility<T extends { id: string }>(
  items: T[],
  permissions: Permission[],
  userId: string,
  resourceType: ResourceType
): T[] {
  return items.filter(item => {
    const userPerm = permissions.find(
      p => p.resourceId === item.id && p.userId === userId && p.resourceType === resourceType
    )
    
    // If no explicit permission, check scope
    if (!userPerm) {
      const visibility = permissions.find(
        p => p.resourceId === item.id && p.resourceType === resourceType
      )
      
      // If resource is private and user is not owner, deny
      if (visibility?.scope === 'private') {
        const ownerPerm = permissions.find(
          p => p.resourceId === item.id && p.level === 'owner'
        )
        return ownerPerm?.userId === userId
      }
      
      // If shared, allow if user is in allowed list
      if (visibility?.scope === 'shared') {
        return visibility.allowedUsers?.includes(userId) ?? false
      }
      
      // Public, allow all
      return true
    }
    
    // Has explicit permission
    return userPerm.canView
  })
}

// Helper: Create default permissions for a new resource
export function createDefaultPermissions(
  resourceId: string,
  resourceType: ResourceType,
  ownerId: string,
  scope: DataScope = 'private'
): Permission[] {
  const now = new Date().toISOString()
  
  return [
    {
      id: `perm_${resourceId}_owner`,
      resourceId,
      resourceType,
      userId: ownerId,
      level: 'owner',
      scope,
      canView: true,
      canEdit: true,
      canDelete: true,
      canShare: true,
      canExport: true,
      createdAt: now,
      updatedAt: now,
    }
  ]
}

// Helper: Add member to shared resource
export function addMemberPermission(
  existingPermissions: Permission[],
  resourceId: string,
  resourceType: ResourceType,
  memberUserId: string,
  level: PermissionLevel = 'viewer',
  addedBy: string
): Permission[] {
  const now = new Date().toISOString()
  
  // Check if already exists
  const existing = existingPermissions.find(
    p => p.resourceId === resourceId && p.userId === memberUserId
  )
  
  if (existing) {
    // Update level
    const permUpdate = DEFAULT_PERMISSIONS[level]
    return existingPermissions.map(p =>
      p.id === existing.id
        ? { ...p, ...permUpdate, updatedAt: now }
        : p
    )
  }
  
  // Add new permission
  const permBase = DEFAULT_PERMISSIONS[level]
  const newPerm: Permission = {
    id: `perm_${resourceId}_${memberUserId}`,
    resourceId,
    resourceType,
    userId: memberUserId,
    scope: 'shared',
    ...permBase,
    createdAt: now,
    updatedAt: now,
  }
  
  return [...existingPermissions, newPerm]
}

// Helper: Remove member from shared resource
export function removeMemberPermission(
  existingPermissions: Permission[],
  resourceId: string,
  memberUserId: string
): Permission[] {
  return existingPermissions.filter(
    p => !(p.resourceId === resourceId && p.userId === memberUserId)
  )
}
