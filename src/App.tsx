import React, { useEffect } from 'react'
import { useKeyboardShortcuts } from './core/hooks/useKeyboardShortcuts'
import { setupCommandBarShortcuts } from './core/store/commandStore'
import { AppShell } from './components/layout/AppShell'
import { RecordForm } from './components/records/RecordForm'
import { HomePage } from './pages/HomePage'
import { CalendarPage } from './pages/CalendarPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { FinancePage } from './pages/FinancePage'
import { NotesPage } from './pages/NotesPage'
import { SettingsPage } from './pages/SettingsPage'
import { ProjectWizardPage } from './pages/ProjectWizardPage'
import { PersonalAccountsPage } from './pages/PersonalAccountsPage'
import { LineBotPage } from './pages/LineBotPage'
import { KanbanBoard } from './components/projects/KanbanBoard'
import { TodoListPage } from './pages/TodoListPage'
import { LineSimulatorPage } from './pages/LineSimulatorPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { DataManagerPage } from './pages/DataManagerPage'
import { useUIStore } from './core/store/uiStore'
import { useRecordStore } from './core/store/recordStore'
import { useAccountBookStore } from './core/store/accountBookStore'
import { useAuthStore } from './core/store/authStore'
import { LoginPage } from './pages/LoginPage'
import { useChallengeStore } from './core/store/challengeStore'
import { useCustomCategoryStore } from './core/store/customCategoryStore'
import { ChallengeEntryModal } from './components/records/ChallengeEntryModal'
import { ProfileBindingModal } from './components/common/ProfileBindingModal'
import { ErrorBoundary } from './components/common/ErrorBoundary'

function App() {
  const { activePage, loadSettings, theme } = useUIStore()
  
  // Apply theme class on mount and when theme changes
  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'light')
    root.classList.add(theme)
  }, [theme])
  
  // Register global keyboard shortcuts
  useKeyboardShortcuts()
  useEffect(() => {
    const cleanup = setupCommandBarShortcuts()
    return cleanup
  }, [])
  const { setRecords, setLoading } = useRecordStore()
  const { setAccountBooks } = useAccountBookStore()
  const { setEntries } = useChallengeStore()
  const { setCategories } = useCustomCategoryStore()
  const { user, isLoading: authLoading, loadUser } = useAuthStore()
  
  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      
      // Load user auth state
      await loadUser()
      
      try {
        // Load settings
        await loadSettings()
        
        // Load records from database
        if (window.electronAPI) {
          const records = await window.electronAPI.records.getAll()
          setRecords(records)
          
          const accountBooks = await window.electronAPI.accountBooks.getAll()
          setAccountBooks(accountBooks)
          if (window.electronAPI.challengeEntries) setEntries(await window.electronAPI.challengeEntries.getAll())
          if (window.electronAPI.customCategories) setCategories(await window.electronAPI.customCategories.getAll())
        }
      } catch (error) {
        console.error('Error loading data:', error)
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [])
  
  // Render active page
  const renderPage = () => {
    switch (activePage) {
      case 'onboarding':
        return <OnboardingPage />
      case 'home':
        return <HomePage />
      case 'calendar':
        return <CalendarPage />
      case 'projects':
        return <ProjectsPage />
      case 'wizard':
        return <ProjectWizardPage />
      case 'kanban':
        return <KanbanBoard />
      case 'todos':
        return <TodoListPage />
      case 'finance':
        return <FinancePage />
      case 'notes':
        return <NotesPage />
      case 'accounts':
        return <PersonalAccountsPage />
      case 'linebot':
        return <LineBotPage />
      case 'line-sim':
        return <LineSimulatorPage />
      case 'data-manager':
        return <DataManagerPage />
      case 'settings':
        return <SettingsPage />
      default:
        return <CalendarPage />
    }
  }
  
  // Show login page if not authenticated
  if (!authLoading && !user) {
    return <LoginPage />
  }
  
  // Show loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-surface-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl 
                          bg-gradient-to-br from-primary-500 to-secondary-500 mb-4 animate-pulse">
            <span className="text-2xl font-bold text-white">M</span>
          </div>
          <p className="text-surface-400">กำลังโหลด...</p>
        </div>
      </div>
    )
  }
  
  return (
    <ErrorBoundary>
      <>
        <AppShell>
          {renderPage()}
        </AppShell>
        <RecordForm />
        <ChallengeEntryModal />
        <ProfileBindingModal />
      </>
    </ErrorBoundary>
  )
}

export default App
