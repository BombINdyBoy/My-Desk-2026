// ========== UserSwitcher ==========
// สลับผู้ใช้และกลุ่ม

import React, { useState } from 'react'
import { 
  Users, ChevronDown, Check, Plus, Settings,
  User, Users2, LogOut
} from 'lucide-react'
import { useUserStore } from '../../core/store/userStore'
import { UserProfile, UserGroup, getRoleLabel, getRoleColor } from '../../core/types/user'

export function UserSwitcher() {
  const { 
    users, 
    groups, 
    currentSession, 
    switchUser,
    getCurrentUser,
    getCurrentGroup
  } = useUserStore()
  
  const [isOpen, setIsOpen] = useState(false)
  const [showGroups, setShowGroups] = useState(false)
  
  const currentUser = getCurrentUser()
  const currentGroup = getCurrentGroup()

  if (!currentUser || !currentGroup) return null

  return (
    <div className="relative">
      {/* Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-surface-800 hover:bg-surface-700 border border-surface-700 rounded-xl transition-colors"
      >
        <span className="text-xl">{currentUser.avatar}</span>
        <div className="text-left">
          <div className="text-xs font-medium text-white">{currentUser.name}</div>
          <div className="text-[10px] text-surface-400">{currentGroup.icon} {currentGroup.name}</div>
        </div>
        <ChevronDown size={14} className="text-surface-400" />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-surface-800 border border-surface-700 rounded-2xl shadow-2xl z-50 overflow-hidden">
          {/* Current User */}
          <div className="p-3 border-b border-surface-700">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{currentUser.avatar}</span>
              <div>
                <div className="text-sm font-medium text-white">{currentUser.name}</div>
                <div className="text-xs text-surface-400">
                  <span style={{ color: getRoleColor(currentUser.role) }}>
                    {getRoleLabel(currentUser.role)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Switch User */}
          <div className="p-2 border-b border-surface-700">
            <div className="text-[10px] text-surface-500 px-2 mb-1">สลับผู้ใช้:</div>
            <div className="space-y-1">
              {users.map(user => (
                <button
                  key={user.id}
                  onClick={() => {
                    switchUser(user.id, currentGroup.id)
                    setIsOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm transition-colors ${
                    currentUser.id === user.id
                      ? 'bg-primary-600/20 text-primary-400'
                      : 'text-surface-300 hover:bg-surface-700'
                  }`}
                >
                  <span>{user.avatar}</span>
                  <span className="flex-1 text-left">{user.name}</span>
                  {currentUser.id === user.id && <Check size={14} />}
                </button>
              ))}
            </div>
          </div>

          {/* Switch Group */}
          <div className="p-2 border-b border-surface-700">
            <div className="text-[10px] text-surface-500 px-2 mb-1">สลับกลุ่ม:</div>
            <div className="space-y-1">
              {groups.map(group => (
                <button
                  key={group.id}
                  onClick={() => {
                    switchUser(currentUser.id, group.id)
                    setIsOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm transition-colors ${
                    currentGroup.id === group.id
                      ? 'bg-primary-600/20 text-primary-400'
                      : 'text-surface-300 hover:bg-surface-700'
                  }`}
                >
                  <span>{group.icon}</span>
                  <span className="flex-1 text-left">{group.name}</span>
                  <span className="text-[10px] text-surface-500">
                    {group.members.length} คน
                  </span>
                  {currentGroup.id === group.id && <Check size={14} />}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="p-2">
            <button
              onClick={() => {
                // TODO: Open user management
                setIsOpen(false)
              }}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm text-surface-300 hover:bg-surface-700 transition-colors"
            >
              <Settings size={14} />
              <span>จัดการผู้ใช้และกลุ่ม</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default UserSwitcher
