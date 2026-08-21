import React, { useState, useCallback, useRef } from 'react'
import { Sidebar } from './Sidebar'
import { BottomDock } from './BottomDock'
import { FilterPanel } from '../common/FilterPanel'
import { DateTimeDisplay } from '../common/DateTimeDisplay'
import { DockHeader } from './DockHeader'
import { useUIStore } from '../../core/store/uiStore'
import { Filter, GripVertical } from 'lucide-react'

interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const { 
    sidebarPosition, sidebarMode, bottomDockMode, navMode, displayDensity, 
    filterMode, isFilterOpen, toggleFilter, setFilterOpen 
  } = useUIStore()
  
  const isSidebar = navMode === 'sidebar' && sidebarMode !== 'hidden'
  // Dock navigation is a real layout mode. Do not let an old bottomDockMode
  // preference from the sidebar era hide the dock completely.
  const isDock = navMode === 'dock'
  const showFilter = filterMode !== 'hidden'
  
  // Edge drag state
  const [isDraggingEdge, setIsDraggingEdge] = useState(false)
  const dragStartX = useRef(0)
  
  // Handle drag from right edge to open filter
  const handleEdgeMouseDown = useCallback((e: React.MouseEvent) => {
    if (filterMode === 'hidden') return
    dragStartX.current = e.clientX
    setIsDraggingEdge(true)
    
    const handleMouseMove = (e: MouseEvent) => {
      const diff = dragStartX.current - e.clientX
      if (diff > 50 && !isFilterOpen) {
        setFilterOpen(true)
      }
    }
    
    const handleMouseUp = () => {
      setIsDraggingEdge(false)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
    
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
  }, [filterMode, isFilterOpen, setFilterOpen])
  
  // Handle double-click on right edge to toggle filter
  const handleEdgeDoubleClick = useCallback(() => {
    if (filterMode !== 'hidden') {
      toggleFilter()
    }
  }, [filterMode, toggleFilter])
  
  return (
    <div className={`flex h-screen bg-surface-900 overflow-hidden density-${displayDensity}`}>
      {/* Left Sidebar */}
      {isSidebar && sidebarPosition === 'left' && (
        <Sidebar position="left" />
      )}
      
      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Dock mode gets a compact app header; sidebar mode keeps the clock centered. */}
        {navMode === 'dock' ? <DockHeader /> : <DateTimeDisplay />}
        
        {/* Content Area */}
        <div className="flex-1 min-h-0 overflow-hidden" style={{ padding: 'var(--density-padding-lg)' }}>
          {children}
        </div>
        
        {/* Bottom Dock */}
        {isDock && <BottomDock />}
      </main>
      
      {/* Right Sidebar */}
      {isSidebar && sidebarPosition === 'right' && (
        <Sidebar position="right" />
      )}
      
      {/* Filter Panel on right side (only in side mode) */}
      {filterMode === 'side' && isFilterOpen && <FilterPanel />}
      
      {/* Filter Toggle Button (when filter is closed) */}
      {showFilter && !isFilterOpen && (
        <div className="fixed right-4 top-20 z-40 flex flex-col gap-2">
          <button
            onClick={toggleFilter}
            className="p-2 bg-primary-600 hover:bg-primary-700 text-white 
                       rounded-lg shadow-lg transition-all flex items-center gap-2"
            title="เปิดตัวกรอง (Ctrl+F)"
          >
            <Filter size={18} />
            <span className="text-sm">ตัวกรอง</span>
          </button>
        </div>
      )}
      
      {/* Right Edge Drag Zone (for opening filter by dragging) */}
      {showFilter && !isFilterOpen && (
        <div 
          className="fixed right-0 top-0 bottom-0 w-2 cursor-col-resize z-30 
                     hover:bg-primary-500/20 transition-colors"
          onMouseDown={handleEdgeMouseDown}
          onDoubleClick={handleEdgeDoubleClick}
          title="ลากไปซ้ายเพื่อเปิดตัวกรอง หรือ Double-click"
        >
          <div className="absolute right-0 top-1/2 -translate-y-1/2 -translate-x-1/2 
                          opacity-0 hover:opacity-100 transition-opacity">
            <GripVertical size={16} className="text-surface-400" />
          </div>
        </div>
      )}
    </div>
  )
}
