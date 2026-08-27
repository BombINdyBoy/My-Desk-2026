import React, { useState, useRef, useCallback, useEffect } from 'react'
import {
  Plus, Calendar, FileText, Wallet, Target, Bell,
  MoreHorizontal, Globe, Calculator, Home, FolderKanban, StickyNote, Settings,
  List, Grid3x3, Eye, EyeOff, Monitor, Landmark, Bot, MessageCircle, Database, Printer, Sun, Moon,
  Command
} from 'lucide-react'
import { useUIStore } from '../../core/store/uiStore'
import { useAuthStore } from '../../core/store/authStore'
import { useCommandStore } from '../../core/store/commandStore'
import { useI18n } from '../../core/utils/i18n'
import { ActivePage } from '../../core/store/uiStore'
import { NotificationCenter } from '../common/NotificationCenter'
import { UserSwitcher } from '../common/UserSwitcher'
import { useRecordStore } from '../../core/store/recordStore'
import { generateCalendarPrintHtml, openPrintWindow } from '../../core/utils/export'

interface DockItem {
  id: string
  icon: React.ReactNode
  label: string
  action?: () => void
  href?: string
}

export function BottomDock() {
  const { t } = useI18n()
  const {
    activePage, setActivePage, openRecordForm,
    bottomDockMode, setBottomDockMode,
    calendarView, setCalendarView, selectedDate, weekStartDay, theme, setTheme,
    dockOrder, moveDockItem
  } = useUIStore()
  const { records } = useRecordStore()
  const { user } = useAuthStore()
  const { openCommandBar } = useCommandStore()
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)
  const [showDockSettings, setShowDockSettings] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [isSortMode, setIsSortMode] = useState(false)
  const { logout } = useAuthStore()
  const [localHovered, setLocalHovered] = useState(false)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dockRef = useRef<HTMLDivElement>(null)

  const isAuto = bottomDockMode === 'auto'
  const isVisible = bottomDockMode === 'show' || (isAuto && localHovered)
  const iconSize = 16

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    }
  }, [])

  // Close menus on outside click
  useEffect(() => {
    if (!showUserMenu && !showDockSettings) return
    const handleClick = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setShowUserMenu(false)
        setShowDockSettings(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showUserMenu, showDockSettings])

  const handleMouseEnter = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
    setLocalHovered(true)
  }, [])

  const handleMouseLeave = useCallback(() => {
    if (isAuto) {
      hideTimerRef.current = setTimeout(() => {
        setLocalHovered(false)
        setShowDockSettings(false)
      }, 300) // small delay so mouse can move from trigger to dock bar
    }
  }, [isAuto])

  // Context-aware quick actions based on active page
  const getContextActions = (): DockItem[] => {
    switch (activePage) {
      case 'calendar':
        return [
          { id: 'print-calendar', icon: <Printer size={iconSize} />, label: 'พิมพ์ปฏิทิน', action: () => openPrintWindow(generateCalendarPrintHtml(records, selectedDate, weekStartDay)) },
        ]
      case 'finance':
        return [
          { id: 'add-income', icon: <Wallet size={iconSize} />, label: 'เพิ่มรายรับ', action: () => openRecordForm('finance') },
          { id: 'add-expense', icon: <Wallet size={iconSize} />, label: 'เพิ่มรายจ่าย', action: () => openRecordForm('finance') },
        ]
      case 'projects':
        return [
          { id: 'add-project', icon: <Target size={iconSize} />, label: 'เพิ่มโปรเจกต์', action: () => openRecordForm('goal') },
        ]
      default:
        return [
          { id: 'add-note', icon: <FileText size={iconSize} />, label: 'เพิ่มบันทึก', action: () => openRecordForm('note') },
        ]
    }
  }

  // All nav items (unsorted) - Project Wizard hidden, Kanban + Todo added
  const allNavItems: Record<string, DockItem> = {
    home: { id: 'nav-home', icon: <Home size={iconSize} />, label: 'หน้าหลัก', action: () => setActivePage('home' as ActivePage) },
    calendar: { id: 'nav-calendar', icon: <Calendar size={iconSize} />, label: 'ปฏิทิน', action: () => setActivePage('calendar' as ActivePage) },
    kanban: { id: 'nav-kanban', icon: <Grid3x3 size={iconSize} />, label: 'แผนงาน', action: () => setActivePage('kanban' as ActivePage) },
    todos: { id: 'nav-todos', icon: <List size={iconSize} />, label: 'สิ่งที่ต้องทำ', action: () => setActivePage('todos' as ActivePage) },
    finance: { id: 'nav-finance', icon: <Wallet size={iconSize} />, label: 'การเงิน', action: () => setActivePage('finance' as ActivePage) },
    accounts: { id: 'nav-accounts', icon: <Landmark size={iconSize} />, label: 'บัญชี', action: () => setActivePage('accounts' as ActivePage) },
    notes: { id: 'nav-notes', icon: <StickyNote size={iconSize} />, label: 'บันทึก', action: () => setActivePage('notes' as ActivePage) },
    linebot: { id: 'nav-linebot', icon: <Bot size={iconSize} />, label: 'LINE Bot', action: () => setActivePage('linebot' as ActivePage) },
    'line-sim': { id: 'nav-line-sim', icon: <MessageCircle size={iconSize} />, label: 'LINE จำลอง', action: () => setActivePage('line-sim' as ActivePage) },
    'data-manager': { id: 'nav-data-manager', icon: <Database size={iconSize} />, label: 'จัดการข้อมูล', action: () => setActivePage('data-manager' as ActivePage) },
    settings: { id: 'nav-settings', icon: <Settings size={iconSize} />, label: 'ตั้งค่า', action: () => setActivePage('settings' as ActivePage) },
  }
  // Sort by dockOrder
  const navItems: DockItem[] = dockOrder
    .filter(key => allNavItems[key])
    .map(key => allNavItems[key])

  const contextActions = getContextActions()

  return (
    <div className="relative shrink-0 z-40">
      {/* Hover trigger zone — always visible at bottom edge (auto mode only) */}
      {isAuto && !localHovered && (
        <div
          className="absolute inset-x-0 bottom-0 h-3 z-10 cursor-pointer"
          onMouseEnter={handleMouseEnter}
        />
      )}

      {/* Dock bar container */}
      <div
        ref={dockRef}
        className="flex justify-center px-4 pb-2"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
      <div
        className={`
          flex items-center px-3 gap-1 rounded-2xl
          transition-all duration-300 ease-in-out
          ${isVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-full pointer-events-none'
          }
          bg-surface-900/95 backdrop-blur-md border border-surface-700/70 shadow-xl w-full max-w-[48rem]
        `}
        style={{ height: 'var(--density-dock-height)' }}
      >
        {/* Main Navigation */}
        <div className="flex items-center gap-0.5">
          {navItems.map((item) => {
            const pageId = item.id.replace('nav-', '')
            const isActive = activePage === pageId
            const itemIndex = navItems.indexOf(item)
            const isFirst = itemIndex === 0
            const isLast = itemIndex === navItems.length - 1
            return (
              <div key={item.id} className="relative group">
                {isSortMode ? (
                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => !isFirst && moveDockItem(itemIndex, itemIndex - 1)}
                      disabled={isFirst}
                      className={`p-0.5 rounded text-[10px] transition-all ${isFirst ? 'text-surface-600 cursor-not-allowed' : 'text-surface-400 hover:text-white hover:bg-surface-700'}`}
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => item.action?.()}
                      className={`p-1.5 rounded-lg transition-all ${isActive ? 'bg-primary-600/30 text-primary-400' : 'text-surface-400 hover:bg-surface-700/80'}`}
                    >
                      {item.icon}
                    </button>
                    <button
                      onClick={() => !isLast && moveDockItem(itemIndex, itemIndex + 1)}
                      disabled={isLast}
                      className={`p-0.5 rounded text-[10px] transition-all ${isLast ? 'text-surface-600 cursor-not-allowed' : 'text-surface-400 hover:text-white hover:bg-surface-700'}`}
                    >
                      ▼
                    </button>
                  </div>
                ) : (
                  <>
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
                  </>
                )}
              </div>
            )
          })}
        </div>

        {/* Divider */}
        <div className="w-px h-4 bg-surface-700 mx-1" />

        {/* Quick Actions / Calendar View Controls */}
        <div className="flex items-center gap-0.5">
          {contextActions.map((item) => {
            const isActive = activePage === 'calendar' && (
              (item.id === 'view-month' && calendarView === 'month') ||
              (item.id === 'view-week' && calendarView === 'week') ||
              (item.id === 'view-day' && calendarView === 'day')
            )
            return (
              <div key={item.id} className="relative group">
                <button
                  onClick={item.action}
                  onMouseEnter={() => setHoveredItem(item.id)}
                  onMouseLeave={() => setHoveredItem(null)}
                  className={`p-1.5 rounded-lg transition-all duration-200 active:scale-95 ${
                    isActive
                      ? 'bg-secondary-600/30 text-secondary-400'
                      : 'hover:bg-surface-700/80 text-surface-400 hover:text-white'
                  }`}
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

        {/* Command Bar Button */}
        <div className="relative group">
          <button
            onClick={openCommandBar}
            onMouseEnter={() => setHoveredItem('command')}
            onMouseLeave={() => setHoveredItem(null)}
            className="p-1.5 rounded-lg hover:bg-surface-700/80 text-surface-400 hover:text-primary-400 transition-all duration-200"
            title="สั่งงานด่วน (Ctrl+K)"
          >
            <Command size={iconSize} />
          </button>
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1
                          bg-surface-900 text-white text-[10px] rounded-md whitespace-nowrap
                          border border-surface-600 shadow-lg z-50
                          opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            สั่งงานด่วน ⌘K
          </div>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right side: Notifications + User + Settings */}
        <div className="flex items-center gap-1">
          {/* Notifications */}
          <div className="relative group">
            <button
              onMouseEnter={() => setHoveredItem('notif')}
              onMouseLeave={() => setHoveredItem(null)}
              className="p-1.5 rounded-lg hover:bg-surface-700/80 text-surface-400 hover:text-white transition-all duration-200"
            >
              <Bell size={iconSize} />
            </button>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1
                            bg-surface-900 text-white text-[10px] rounded-md whitespace-nowrap
                            border border-surface-600 shadow-lg z-50
                            opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              แจ้งเตือน
            </div>
          </div>

          {/* User Switcher */}
          <UserSwitcher />

          {/* Divider */}
          <div className="w-px h-4 bg-surface-700 mx-0.5" />

          {/* Theme toggle beside settings */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-1.5 rounded-lg hover:bg-surface-700/80 text-surface-400 hover:text-white transition-all duration-200"
            title={theme === 'dark' ? 'โทนสว่าง' : 'โทนมืด'}
            aria-label={theme === 'dark' ? 'เปลี่ยนเป็นโทนสว่าง' : 'เปลี่ยนเป็นโทนมืด'}
          >
            {theme === 'dark' ? <Sun size={iconSize} /> : <Moon size={iconSize} />}
          </button>

          {/* Dock visibility toggle */}
          <div className="relative">
            <button
              onClick={() => setShowDockSettings(!showDockSettings)}
              onMouseEnter={() => setHoveredItem('dock-settings')}
              onMouseLeave={() => setHoveredItem(null)}
              className="p-1.5 rounded-lg hover:bg-surface-700/80 text-surface-500 hover:text-white transition-all duration-200"
              title="ตั้งค่า Docker"
            >
              {bottomDockMode === 'show' ? <Eye size={iconSize} /> :
               bottomDockMode === 'auto' ? <Monitor size={iconSize} /> :
               <EyeOff size={iconSize} />}
            </button>

            {/* Dock settings dropdown */}
            {showDockSettings && (
              <div className="absolute bottom-full right-0 mb-2 p-2 bg-surface-900 border border-surface-600 rounded-xl shadow-2xl z-50 w-40">
                <div className="text-[10px] text-surface-400 mb-1.5 px-1">แสดง Docker:</div>
                {[
                  { value: 'show' as const, label: 'แสดง始终', icon: <Eye size={12} /> },
                  { value: 'auto' as const, label: 'ซ่อนอัตโนมัติ', icon: <Monitor size={12} /> },
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => { setBottomDockMode(opt.value); setShowDockSettings(false) }}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all ${
                      bottomDockMode === opt.value
                        ? 'bg-primary-600/20 text-primary-400'
                        : 'text-surface-400 hover:bg-surface-700 hover:text-white'
                    }`}
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                ))}
                <div className="border-t border-surface-700 my-1.5" />
                <button
                  onClick={() => { setIsSortMode(!isSortMode); setShowDockSettings(false) }}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all ${
                    isSortMode
                      ? 'bg-secondary-600/20 text-secondary-400'
                      : 'text-surface-400 hover:bg-surface-700 hover:text-white'
                  }`}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M2 12h20"/></svg>
                  {isSortMode ? 'เสร็จสิ้นการเรียง' : 'จัดลำดับเมนู'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      </div> {/* close dock bar container */}

      {/* Floating settings button — visible when dock is auto-hidden */}
      {isAuto && !localHovered && (
        <button
          onClick={() => { handleMouseEnter(); setShowDockSettings(true) }}
          onMouseEnter={handleMouseEnter}
          className="fixed bottom-2 right-2 z-50 p-2 rounded-full
                     bg-surface-800/90 border border-surface-700/70 shadow-lg
                     text-surface-400 hover:text-primary-400 hover:bg-surface-700
                     transition-all duration-200 backdrop-blur-sm"
          title="เปิด Dock + ตั้งค่า"
        >
          <Settings size={16} />
        </button>
      )}
    </div>
  )
}
