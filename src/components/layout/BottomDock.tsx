import React, { useState } from 'react'
import { 
  Plus, Calendar, FileText, Wallet, Target, Bell, 
  MoreHorizontal, Globe, Calculator, Home, FolderKanban, StickyNote, Settings
} from 'lucide-react'
import { useUIStore } from '../../core/store/uiStore'
import { useI18n } from '../../core/utils/i18n'
import { ActivePage } from '../../core/store/uiStore'

interface DockItem {
  id: string
  icon: React.ReactNode
  label: string
  action?: () => void
  href?: string
}

export function BottomDock() {
  const { t } = useI18n()
  const { activePage, setActivePage, openRecordForm, bottomDockMode, navMode, isDockHovered, setDockHovered } = useUIStore()
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)
  
  const isVisible = navMode === 'dock' || bottomDockMode === 'show' || (bottomDockMode === 'auto' && isDockHovered)
  
  // Icon size based on density
  const iconSize = 16
  
  // Context-aware quick actions based on active page
  const getContextActions = (): DockItem[] => {
    switch (activePage) {
      case 'calendar':
        return [
          { id: 'add-event', icon: <Calendar size={iconSize} />, label: 'เพิ่มเหตุการณ์', action: () => openRecordForm('event') },
          { id: 'add-task', icon: <FileText size={iconSize} />, label: 'เพิ่มงาน', action: () => openRecordForm('task') },
          { id: 'add-reminder', icon: <Bell size={iconSize} />, label: 'เพิ่มแจ้งเตือน', action: () => openRecordForm('reminder') },
        ]
      case 'finance':
        return [
          { id: 'add-income', icon: <Wallet size={iconSize} />, label: 'เพิ่มรายรับ', action: () => openRecordForm('finance') },
          { id: 'add-expense', icon: <Wallet size={iconSize} />, label: 'เพิ่มรายจ่าย', action: () => openRecordForm('finance') },
          { id: 'calculator', icon: <Calculator size={iconSize} />, label: 'เครื่องคำนวณ', action: () => {} },
        ]
      case 'projects':
        return [
          { id: 'add-project', icon: <Target size={iconSize} />, label: 'เพิ่มโปรเจกต์', action: () => openRecordForm('goal') },
          { id: 'add-milestone', icon: <Calendar size={iconSize} />, label: 'เพิ่มไมล์สโตน', action: () => openRecordForm('task') },
        ]
      default:
        return [
          { id: 'add-record', icon: <Plus size={iconSize} />, label: 'สร้างรายการ', action: () => openRecordForm() },
          { id: 'add-note', icon: <FileText size={iconSize} />, label: 'เพิ่มบันทึก', action: () => openRecordForm('note') },
        ]
    }
  }
  
  // Custom app launchers (user-configurable)
  const customApps: DockItem[] = [
    { id: 'browser', icon: <Globe size={iconSize} />, label: 'เบราว์เซอร์', href: 'https://google.com' },
  ]
  
  const contextActions = getContextActions()
  
  // Main navigation items for dock mode
  const navItems: DockItem[] = [
    { id: 'nav-home', icon: <Home size={iconSize} />, label: 'หน้าหลัก', action: () => setActivePage('home' as ActivePage) },
    { id: 'nav-calendar', icon: <Calendar size={iconSize} />, label: 'ปฏิทิน', action: () => setActivePage('calendar' as ActivePage) },
    { id: 'nav-projects', icon: <FolderKanban size={iconSize} />, label: 'โปรเจกต์', action: () => setActivePage('projects' as ActivePage) },
    { id: 'nav-finance', icon: <Wallet size={iconSize} />, label: 'การเงิน', action: () => setActivePage('finance' as ActivePage) },
    { id: 'nav-notes', icon: <StickyNote size={iconSize} />, label: 'บันทึก', action: () => setActivePage('notes' as ActivePage) },
    { id: 'nav-settings', icon: <Settings size={iconSize} />, label: 'ตั้งค่า', action: () => setActivePage('settings' as ActivePage) },
  ]
  
  return (
    <div 
      className="relative shrink-0 flex justify-center px-4 pb-2 z-40"
      onMouseEnter={() => setDockHovered(true)}
      onMouseLeave={() => setDockHovered(false)}
    >
      {/* Hover trigger zone - thin invisible strip at very bottom */}
      <div className="absolute inset-x-0 bottom-0 h-1 z-10" />
      
      {/* Dock bar - Ubuntu-style compact */}
      <div 
        className={`
          flex items-center px-3 gap-1 rounded-2xl
          transition-all duration-300 ease-in-out
          ${isVisible 
            ? 'opacity-100 translate-y-0' 
            : 'opacity-0 translate-y-full pointer-events-none'
          }
          bg-surface-900/95 backdrop-blur-md border border-surface-700/70 shadow-xl w-full max-w-[38rem]
        `}
        style={{ height: 'var(--density-dock-height)' }}
      >
        {/* Main Navigation */}
        <div className="flex items-center gap-0.5">
          {navItems.map((item) => {
            const pageId = item.id.replace('nav-', '')
            const isActive = activePage === pageId
            return (
              <div key={item.id} className="relative group">
                <button
                  onClick={item.action}
                  onMouseEnter={() => setHoveredItem(item.id)}
                  onMouseLeave={() => setHoveredItem(null)}
                  className={`p-1.5 rounded-lg transition-all duration-200 active:scale-95
                    ${isActive 
                      ? 'bg-primary-600/30 text-primary-400 shadow-[0_0_8px_rgba(108,92,231,0.3)]' 
                      : 'hover:bg-surface-700/80 text-surface-400 hover:text-white'}`}
                >
                  {item.icon}
                </button>
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 
                                bg-surface-900 text-white text-[10px] rounded-md whitespace-nowrap
                                border border-surface-600 shadow-lg z-50
                                opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  {item.label}
                </div>
              </div>
            )
          })}
        </div>
        
        {/* Divider */}
        <div className="w-px h-4 bg-surface-700 mx-1" />
        
        {/* Quick Actions */}
        <div className="flex items-center gap-0.5">
          {contextActions.map((item) => (
            <div key={item.id} className="relative group">
              <button
                onClick={item.action}
                onMouseEnter={() => setHoveredItem(item.id)}
                onMouseLeave={() => setHoveredItem(null)}
                className="p-1.5 rounded-lg hover:bg-surface-700/80 
                           text-surface-400 hover:text-white transition-all duration-200
                           active:scale-95"
              >
                {item.icon}
              </button>
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 
                              bg-surface-900 text-white text-[10px] rounded-md whitespace-nowrap
                              border border-surface-600 shadow-lg z-50
                              opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {item.label}
              </div>
            </div>
          ))}
        </div>
        
        {/* Divider */}
        <div className="w-px h-4 bg-surface-700 mx-1" />
        
        {/* Spacer */}
        <div className="flex-1" />
        
        {/* More actions */}
        <div className="relative group">
          <button
            onMouseEnter={() => setHoveredItem('more')}
            onMouseLeave={() => setHoveredItem(null)}
            className="p-1.5 rounded-lg hover:bg-surface-700/80 text-surface-500 hover:text-white 
                       transition-all duration-200 active:scale-95"
          >
            <MoreHorizontal size={iconSize} />
          </button>
          <div className="absolute bottom-full right-0 mb-2 px-2 py-1 
                          bg-surface-900 text-white text-[10px] rounded-md whitespace-nowrap
                          border border-surface-600 shadow-lg z-50
                          opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            เพิ่มเติม
          </div>
        </div>
      </div>
    </div>
  )
}
