import React, { useState } from 'react'
import { 
  Home, Calendar, FolderKanban, Wallet, FileText, 
  Settings, Plus, ChevronLeft, ChevronRight,
  Target, Bell, StickyNote
} from 'lucide-react'
import { useUIStore } from '../../core/store/uiStore'
import { useI18n } from '../../core/utils/i18n'
import { useAuthStore } from '../../core/store/authStore'

interface SidebarProps {
  position: 'left' | 'right'
}

const navItems = [
  { id: 'home', icon: Home, labelKey: 'nav.home' },
  { id: 'calendar', icon: Calendar, labelKey: 'nav.calendar' },
  { id: 'projects', icon: FolderKanban, labelKey: 'nav.projects' },
  { id: 'finance', icon: Wallet, labelKey: 'nav.finance' },
  { id: 'notes', icon: StickyNote, labelKey: 'nav.notes' },
]

// Claude-like toggle icon (spiral/star shape)
function ClaudeIcon({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" 
            fill="url(#claude-gradient)" />
      <path d="M12 6l1.5 3.5L17 11l-3.5 1.5L12 16l-1.5-3.5L7 11l3.5-1.5L12 6z" 
            fill="white" opacity="0.9"/>
      <path d="M16 4l1 2.5L19.5 8 17 9l1 2.5-2-1.5-2 1.5 1-2.5-2.5-1L16 4z" 
            fill="white" opacity="0.6"/>
      <path d="M8 4l1 2.5L4.5 8 7 9 6 11.5 8 10l2 1.5L9 9l2.5-1L8 4z" 
            fill="white" opacity="0.6"/>
      <defs>
        <linearGradient id="claude-gradient" x1="2" y1="2" x2="22" y2="22">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function Sidebar({ position }: SidebarProps) {
  const { t } = useI18n()
  const { 
    sidebarMode, 
    isSidebarHovered, 
    setSidebarHovered, 
    activePage, 
    setActivePage,
    openRecordForm
  } = useUIStore()
  const { user, logout } = useAuthStore()
  
  const [isExpanded, setIsExpanded] = useState(false)
  
  const shouldShowLabels = sidebarMode === 'labels' || 
    (sidebarMode === 'auto' && isExpanded) ||
    (sidebarMode === 'auto' && isSidebarHovered)
  
  const isCollapsed = sidebarMode === 'icons' || 
    (sidebarMode === 'auto' && !isExpanded && !isSidebarHovered)
  
  return (
    <aside
      className={`
        ${position === 'right' ? 'border-l' : 'border-r'}
        border-surface-700 bg-surface-800
        transition-all duration-300 ease-in-out
        ${isCollapsed ? 'w-16' : 'w-64'}
        flex flex-col
      `}
      onMouseEnter={() => setSidebarHovered(true)}
      onMouseLeave={() => setSidebarHovered(false)}
    >
      {/* Top: Claude-like Logo + Toggle */}
      <div className="p-3 border-b border-surface-700">
        <div className="flex items-center gap-2">
          {/* Claude-like icon as collapse/expand toggle */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex-shrink-0 p-1.5 rounded-lg hover:bg-surface-700 transition-all group"
            title={isExpanded ? 'ย่อ' : 'ขยาย'}
          >
            <ClaudeIcon size={28} className="group-hover:scale-110 transition-transform" />
          </button>
          
          {shouldShowLabels && (
            <div className="overflow-hidden flex-1">
              <h1 className="text-white font-semibold text-lg leading-tight">MyDesk</h1>
              <p className="text-surface-400 text-[10px] truncate">Dashboard</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Quick Actions */}
      <div className="p-3 border-b border-surface-700">
        <button
          onClick={() => openRecordForm()}
          className="w-full btn-primary justify-center"
        >
          <Plus size={18} />
          {shouldShowLabels && <span>สร้างรายการ</span>}
        </button>
      </div>
      
      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activePage === item.id
          
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id as any)}
              className={`sidebar-item w-full ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              {shouldShowLabels && (
                <span className="truncate">{t(item.labelKey)}</span>
              )}
            </button>
          )
        })}
      </nav>
      
      {/* Bottom: Settings + User */}
      <div className="p-3 border-t border-surface-700 space-y-1">
        <button
          onClick={() => setActivePage('settings')}
          className={`sidebar-item w-full ${activePage === 'settings' ? 'active' : ''}`}
        >
          <Settings size={18} />
          {shouldShowLabels && <span>{t('nav.settings')}</span>}
        </button>
        
        {/* User Info & Logout */}
        {user && (
          <div className={`flex items-center gap-2 px-2 py-1.5 rounded-lg bg-surface-700/50 ${isCollapsed ? 'justify-center' : ''}`}>
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 
                            flex items-center justify-center flex-shrink-0 overflow-hidden">
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-semibold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            
            {shouldShowLabels && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-white truncate">{user.name}</p>
                  <p className="text-[9px] text-surface-400 truncate capitalize">{user.provider}</p>
                </div>
                <button
                  onClick={logout}
                  className="p-1 rounded hover:bg-surface-600 text-surface-400 hover:text-danger 
                             transition-colors flex-shrink-0"
                  title="ออกจากระบบ"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                    <polyline points="16 17 21 12 16 7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                  </svg>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
