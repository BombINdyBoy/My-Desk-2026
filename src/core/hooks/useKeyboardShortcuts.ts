import { useEffect } from 'react'
import { useUIStore } from '../store/uiStore'
import { useRecordStore } from '../store/recordStore'

/**
 * Global keyboard shortcuts for MyDesk.
 *
 *  Ctrl+F          Toggle filter panel
 *  Ctrl+N          Open new-record form
 *  Ctrl+D          Toggle dark / light theme
 *  Escape          Close any open modal / panel
 *  1 / 2 / 3       Switch calendar view (month / week / day) — only on calendar page
 *  Delete          Delete selected records
 */
export function useKeyboardShortcuts() {
  const {
    activePage,
    toggleFilter,
    openRecordForm,
    isRecordFormOpen,
    closeRecordForm,
    isFilterOpen,
    setFilterOpen,
    setCalendarView,
    selectedCalendarDates,
    setSelectedCalendarDates,
    challengeEntryEventId,
    closeChallengeEntry,
    theme,
    setTheme,
  } = useUIStore()

  const { selectedRecords, deleteMultipleRecords } = useRecordStore()

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable

      // --- Escape: always works, even inside inputs ---
      if (e.key === 'Escape') {
        e.preventDefault()
        if (isRecordFormOpen) {
          closeRecordForm()
        } else if (challengeEntryEventId) {
          closeChallengeEntry()
        } else if (isFilterOpen) {
          setFilterOpen(false)
        }
        return
      }

      // Everything else is blocked when typing in an input
      if (isInput) return

      const ctrl = e.ctrlKey || e.metaKey

      // Ctrl+F — toggle filter
      if (ctrl && e.key === 'f') {
        e.preventDefault()
        toggleFilter()
        return
      }

      // Ctrl+N — new record
      if (ctrl && e.key === 'n') {
        e.preventDefault()
        openRecordForm()
        return
      }

      // Ctrl+D — toggle theme (light ↔ dark)
      if (ctrl && e.key === 'd') {
        e.preventDefault()
        setTheme(theme === 'dark' ? 'light' : 'dark')
        return
      }

      // Number keys 1-3 — calendar view shortcuts (only on calendar page)
      if (activePage === 'calendar' && !ctrl && !e.altKey && !e.shiftKey) {
        if (e.key === '1') {
          e.preventDefault()
          setCalendarView('month')
          return
        }
        if (e.key === '2') {
          e.preventDefault()
          setCalendarView('week')
          return
        }
        if (e.key === '3') {
          e.preventDefault()
          setCalendarView('day')
          return
        }
      }

      // Delete / Backspace — delete selected records
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedRecords.length > 0) {
        e.preventDefault()
        if (window.confirm(`ลบ ${selectedRecords.length} รายการที่เลือก?`)) {
          deleteMultipleRecords(selectedRecords)
        }
        return
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [
    activePage,
    toggleFilter,
    openRecordForm,
    isRecordFormOpen,
    closeRecordForm,
    isFilterOpen,
    setFilterOpen,
    setCalendarView,
    selectedRecords,
    deleteMultipleRecords,
    challengeEntryEventId,
    closeChallengeEntry,
    theme,
    setTheme,
  ])
}
