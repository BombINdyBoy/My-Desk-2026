// CommandStore — จัดการสถานะ CommandBar

import { create } from 'zustand'

interface CommandStore {
  isCommandBarOpen: boolean
  openCommandBar: () => void
  closeCommandBar: () => void
  toggleCommandBar: () => void
}

export const useCommandStore = create<CommandStore>((set) => ({
  isCommandBarOpen: false,
  
  openCommandBar: () => set({ isCommandBarOpen: true }),
  closeCommandBar: () => set({ isCommandBarOpen: false }),
  toggleCommandBar: () => set((state) => ({ isCommandBarOpen: !state.isCommandBarOpen })),
}))

// Keyboard shortcut handler (call once in App)
export function setupCommandBarShortcuts() {
  const handleKeyDown = (e: KeyboardEvent) => {
    // Ctrl+K or Cmd+K to toggle command bar
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault()
      useCommandStore.getState().toggleCommandBar()
    }
  }
  
  window.addEventListener('keydown', handleKeyDown)
  return () => window.removeEventListener('keydown', handleKeyDown)
}
