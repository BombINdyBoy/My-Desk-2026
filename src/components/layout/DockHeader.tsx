import React from 'react'
import { Calendar, FolderKanban, Home, Settings, StickyNote, Wallet } from 'lucide-react'
import { NotificationCenter } from '../common/NotificationCenter'
import { useUIStore, ActivePage } from '../../core/store/uiStore'
import { useAuthStore } from '../../core/store/authStore'
import { DateTimeDisplay } from '../common/DateTimeDisplay'

const navItems: Array<{ id: ActivePage; label: string; icon: React.ReactNode }> = [
  { id: 'home', label: 'ภาพรวม', icon: <Home size={15} /> },
  { id: 'calendar', label: 'กิจกรรม', icon: <Calendar size={15} /> },
  { id: 'projects', label: 'แผนงาน', icon: <FolderKanban size={15} /> },
  { id: 'finance', label: 'บัญชี', icon: <Wallet size={15} /> },
  { id: 'notes', label: 'บันทึก', icon: <StickyNote size={15} /> },
]

export function DockHeader() {
  const { activePage, setActivePage } = useUIStore()
  const { user } = useAuthStore()

  return (
    <header className="shrink-0 px-4 pt-2 pb-1">
      <div className="h-[60px] rounded-2xl bg-surface-800/90 border border-surface-700/80 shadow-lg flex items-center gap-3 px-4">
        <div className="flex items-center gap-2 min-w-[150px]">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white font-bold shadow-lg shadow-primary-500/20">M</div>
          <div className="leading-none">
            <div className="text-white font-semibold text-base">MyDesk</div>
            <DateTimeDisplay compact />
          </div>
        </div>

        <nav className="flex-1 flex items-center justify-center gap-1 min-w-0">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              title={item.label}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs transition-colors ${activePage === item.id ? 'bg-surface-950 text-white shadow-inner' : 'text-surface-400 hover:text-white hover:bg-surface-700/70'}`}
            >
              {item.icon}<span className="hidden lg:inline">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 min-w-[120px] justify-end">
          <NotificationCenter />
          <button onClick={() => setActivePage('settings')} className={`p-2 rounded-xl transition-colors ${activePage === 'settings' ? 'bg-primary-600/30 text-primary-300' : 'text-surface-400 hover:bg-surface-700 hover:text-white'}`} title="ตั้งค่า">
            <Settings size={16} />
          </button>
          {user && (
            <div className="flex items-center gap-2 max-w-[130px]">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center overflow-hidden shrink-0">
                {user.avatar ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" /> : <span className="text-xs font-semibold text-white">{user.name.charAt(0).toUpperCase()}</span>}
              </div>
              <span className="text-xs text-surface-300 truncate hidden xl:inline">{user.name}</span>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
