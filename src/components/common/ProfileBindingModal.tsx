import React, { useState } from 'react'
import { Users, Minimize2, Maximize2 } from 'lucide-react'
import { useAuthStore } from '../../core/store/authStore'
import { useUserStore } from '../../core/store/userStore'

export function ProfileBindingModal() {
  const { user, bindProfile } = useAuthStore()
  const { users } = useUserStore()
  const [isMinimized, setIsMinimized] = useState(false)

  if (!user || user.profileId) return null

  if (isMinimized) {
    return (
      <button
        onClick={() => setIsMinimized(false)}
        className="fixed bottom-4 right-4 z-[70] flex items-center gap-2 rounded-xl border border-primary-500/50 bg-surface-800 px-3 py-2 text-xs text-white shadow-2xl"
        title="เปิดหน้าต่างเลือกโปรไฟล์"
      >
        <Users size={14} className="text-primary-300" /> เลือกโปรไฟล์
        <Maximize2 size={12} className="text-surface-400" />
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md mx-4 rounded-2xl border border-surface-600 bg-surface-800 shadow-2xl p-6">
        <div className="flex items-start gap-3 mb-2">
          <div className="p-2 rounded-xl bg-primary-600/20 text-primary-300"><Users size={20} /></div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-white">ผูกบัญชีกับผู้ใช้งานในครอบครัว</h2>
            <p className="text-sm text-surface-400 mt-1">เลือกครั้งเดียว เพื่อให้ MyDesk แยกยอดและสิทธิ์ของแต่ละคนได้ถูกต้อง</p>
          </div>
          <button
            onClick={() => setIsMinimized(true)}
            className="p-2 rounded-lg text-surface-400 hover:bg-surface-700 hover:text-white"
            title="ย่อหน้าต่างเลือกโปรไฟล์"
            aria-label="ย่อหน้าต่างเลือกโปรไฟล์"
          >
            <Minimize2 size={16} />
          </button>
        </div>
        <div className="mt-5 space-y-2">
          {users.map(profile => (
            <button key={profile.id} onClick={() => bindProfile(profile.id)} className="w-full flex items-center gap-3 p-3 rounded-xl bg-surface-700/70 hover:bg-surface-600 border border-surface-600 hover:border-primary-500/50 text-left transition-colors">
              <span className="text-2xl">{profile.avatar}</span>
              <span className="flex-1 text-white font-medium">{profile.name}</span>
              <span className="text-xs text-surface-500">เลือกโปรไฟล์นี้</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-surface-500 mt-4">บัญชี: {user.name}{user.email ? ` (${user.email})` : ''}</p>
      </div>
    </div>
  )
}
