import React from 'react'
import { EventSidebar } from './EventSidebar'
import { BottomDock } from './BottomDock'
import { CommandBar } from '../common/CommandBar'
import { useUIStore } from '../../core/store/uiStore'
import { useCommandStore } from '../../core/store/commandStore'

interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const {
    sidebarPosition, sidebarMode, bottomDockMode, navMode, displayDensity,
    filterMode, isFilterOpen, toggleFilter, setFilterOpen, isEventSidebarCollapsed
  } = useUIStore()
  const { isCommandBarOpen, closeCommandBar } = useCommandStore()

  const isDock = navMode === 'dock'
  
  return (
    <div className={`flex h-screen bg-surface-900 overflow-hidden density-${displayDensity}`}>
      {/* Left Event Sidebar (same bg as calendar, no divider) */}
      <div className="flex h-full">
        <EventSidebar />
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Content Area */}
        <div className="flex-1 min-h-0 overflow-hidden" style={{ padding: 'var(--density-padding-lg)' }}>
          {children}
        </div>

        {/* Bottom Dock */}
        {isDock && <BottomDock />}
      </main>

      {/* Command Bar */}
      <CommandBar isOpen={isCommandBarOpen} onClose={closeCommandBar} />
    </div>
  )
}
