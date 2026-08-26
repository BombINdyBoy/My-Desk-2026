// Permission Store
// Manages data access control for all resources

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import {
  Permission,
  ResourceType,
  PermissionLevel,
  DataScope,
  createDefaultPermissions,
  addMemberPermission,
  removeMemberPermission,
} from '../types/permissions'

interface PermissionState {
  permissions: Permission[]
  
  // Actions
  grantPermission: (
    resourceId: string,
    resourceType: ResourceType,
    userId: string,
    level: PermissionLevel,
    scope?: DataScope
  ) => void
  
  revokePermission: (resourceId: string, userId: string) => void
  
  updatePermissionLevel: (
    resourceId: string,
    userId: string,
    level: PermissionLevel
  ) => void
  
  getPermissionsForResource: (resourceId: string) => Permission[]
  getPermissionsForUser: (userId: string) => Permission[]
  hasPermission: (
    resourceId: string,
    userId: string,
    action: 'view' | 'edit' | 'delete' | 'share' | 'export'
  ) => boolean
  
  // Bulk operations
  initializeResourcePermissions: (
    resourceId: string,
    resourceType: ResourceType,
    ownerId: string,
    scope?: DataScope
  ) => void
  
  shareResource: (
    resourceId: string,
    userIds: string[],
    level: PermissionLevel
  ) => void
  
  // Cleanup
  removeResourcePermissions: (resourceId: string) => void
}

export const usePermissionStore = create<PermissionState>()(
  persist(
    (set, get) => ({
      permissions: [],
      
      grantPermission: (
        resourceId: string,
        resourceType: ResourceType,
        userId: string,
        level: PermissionLevel,
        scope: DataScope = 'shared'
      ) => {
        set((state) => {
          // Check if already has permission
          const existing = state.permissions.find(
            p => p.resourceId === resourceId && p.userId === userId
          )
          
          if (existing) {
            // Update level
            return {
              permissions: state.permissions.map(p =>
                p.id === existing.id
                  ? { ...p, level, scope, updatedAt: new Date().toISOString() }
                  : p
              )
            }
          }
          
          // Add new permission
          const now = new Date().toISOString()
          const newPerm: Permission = {
            id: `perm_${resourceId}_${userId}`,
            resourceId,
            resourceType,
            userId,
            level,
            scope,
            canView: true,
            canEdit: level !== 'viewer',
            canDelete: level === 'owner' || level === 'admin',
            canShare: level === 'owner' || level === 'admin',
            canExport: level !== 'viewer',
            createdAt: now,
            updatedAt: now,
          }
          
          return { permissions: [...state.permissions, newPerm] }
        })
      },
      
      revokePermission: (resourceId: string, userId: string) => {
        set((state) => ({
          permissions: state.permissions.filter(
            p => !(p.resourceId === resourceId && p.userId === userId)
          )
        }))
      },
      
      updatePermissionLevel: (
        resourceId: string,
        userId: string,
        level: PermissionLevel
      ) => {
        set((state) => ({
          permissions: state.permissions.map(p =>
            p.resourceId === resourceId && p.userId === userId
              ? { ...p, level, updatedAt: new Date().toISOString() }
              : p
          )
        }))
      },
      
      getPermissionsForResource: (resourceId: string) => {
        return get().permissions.filter(p => p.resourceId === resourceId)
      },
      
      getPermissionsForUser: (userId: string) => {
        return get().permissions.filter(p => p.userId === userId)
      },
      
      hasPermission: (
        resourceId: string,
        userId: string,
        action: 'view' | 'edit' | 'delete' | 'share' | 'export'
      ) => {
        const perm = get().permissions.find(
          p => p.resourceId === resourceId && p.userId === userId
        )
        
        if (!perm) return false
        if (perm.expiresAt && new Date(perm.expiresAt) < new Date()) return false
        
        switch (action) {
          case 'view': return perm.canView
          case 'edit': return perm.canEdit
          case 'delete': return perm.canDelete
          case 'share': return perm.canShare
          case 'export': return perm.canExport
          default: return false
        }
      },
      
      initializeResourcePermissions: (
        resourceId: string,
        resourceType: ResourceType,
        ownerId: string,
        scope: DataScope = 'private'
      ) => {
        set((state) => {
          // Check if already initialized
          const existing = state.permissions.find(
            p => p.resourceId === resourceId && p.level === 'owner'
          )
          
          if (existing) return state
          
          const defaultPerms = createDefaultPermissions(
            resourceId,
            resourceType,
            ownerId,
            scope
          )
          
          return { permissions: [...state.permissions, ...defaultPerms] }
        })
      },
      
      shareResource: (
        resourceId: string,
        userIds: string[],
        level: PermissionLevel
      ) => {
        set((state) => {
          let newPermissions = [...state.permissions]
          
          for (const userId of userIds) {
            newPermissions = addMemberPermission(
              newPermissions,
              resourceId,
              'account',  // Default resource type
              userId,
              level,
              'system'
            )
          }
          
          return { permissions: newPermissions }
        })
      },
      
      removeResourcePermissions: (resourceId: string) => {
        set((state) => ({
          permissions: state.permissions.filter(
            p => p.resourceId !== resourceId
          )
        }))
      },
    }),
    {
      name: 'mydesk-permissions',
    }
  )
)
