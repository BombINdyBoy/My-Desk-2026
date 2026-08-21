import { create } from 'zustand'
import { 
  Project, ProjectRequirement, KanbanBoard, KanbanCard, 
  KanbanColumn, FeatureItem, GeneratedDocument, WizardAnswer 
} from '../types/project'
import { v4 as uuidv4 } from 'uuid'

interface ProjectState {
  projects: Project[]
  currentProject: Project | null
  currentStep: number
  wizardAnswers: WizardAnswer[]
  
  // Project actions
  createProject: (name: string, description: string) => void
  setCurrentProject: (project: Project | null) => void
  updateProjectStatus: (status: Project['status']) => void
  
  // Wizard actions
  setWizardStep: (step: number) => void
  setWizardAnswer: (answer: WizardAnswer) => void
  completeWizard: () => void
  
  // Kanban actions
  addCard: (columnId: string, card: Omit<KanbanCard, 'id' | 'createdAt' | 'updatedAt'>) => void
  moveCard: (cardId: string, fromColumnId: string, toColumnId: string) => void
  reorderCard: (cardId: string, toColumnId: string, toIndex: number) => void
  updateCard: (cardId: string, updates: Partial<KanbanCard>) => void
  deleteCard: (cardId: string) => void
  
  // Document actions
  generateDocument: (type: GeneratedDocument['type']) => void
  getDocument: (docId: string) => GeneratedDocument | undefined
  
  // Feature actions
  addFeature: (feature: Omit<FeatureItem, 'id'>) => void
  updateFeatureStatus: (featureId: string, status: FeatureItem['status']) => void
}

// Default Kanban columns
const defaultColumns: KanbanColumn[] = [
  { id: 'backlog', title: '📋 Backlog', order: 0, cards: [] },
  { id: 'todo', title: '📝 To Do', order: 1, cards: [] },
  { id: 'in-progress', title: '🔄 In Progress', order: 2, cards: [] },
  { id: 'review', title: '👀 Review', order: 3, cards: [] },
  { id: 'done', title: '✅ Done', order: 4, cards: [] },
]

// Generate document content based on type
function generateDocContent(type: string, project: Project): string {
  const req = project.requirement
  
  switch (type) {
    case 'requirements':
      return `# 📋 ${project.name} - Requirements

## วัตถุประสงค์
${req?.objective || 'ไม่ได้ระบุ'}

## กลุ่มเป้าหมาย
${req?.targetUsers?.map(u => `- ${u}`).join('\n') || '- ไม่ได้ระบุ'}

## Tech Stack
${req?.techStack?.map(t => `- ${t}`).join('\n') || '- ไม่ได้ระบุ'}

## ฟีเจอร์ทั้งหมด
${req?.features?.map(f => `### ${f.name} (${f.priority})
${f.description}
- สถานะ: ${f.status}
- ระยะเวลา: ${f.estimatedDays} วัน
`).join('\n') || 'ยังไม่มีฟีเจอร์'}

## กำหนดส่ง
${req?.deadline || 'ไม่ได้ระบุ'}
`
    
    case 'architecture':
      return `# 🏗️ ${project.name} - Architecture

## Tech Stack
${req?.techStack?.join(', ') || 'React + TypeScript'}

## Components
- UI Components
- State Management
- Data Layer
- API Layer

## Data Flow
User Action → Component → Store → IPC → Database
`
    
    case 'roadmap':
      return `# 🗺️ ${project.name} - Roadmap

## Milestones
${req?.features?.filter(f => f.priority === 'must').map((f, i) => 
  `### Milestone ${i + 1}: ${f.name}\n- ระยะเวลา: ${f.estimatedDays} วัน\n`
).join('\n') || 'ยังไม่มี milestones'}

## Timeline
เริ่มต้น: ${new Date().toLocaleDateString('th-TH')}
`
    
    case 'ai-prompt':
      return `# 🤖 ${project.name} - AI Prompt

## สำหรับสั่งงาน AI Agent

### Context
- ชื่อโปรเจกต์: ${project.name}
- ${req?.objective || ''}
- Tech Stack: ${req?.techStack?.join(', ') || ''}

### ฟีเจอร์ที่ต้องทำ
${req?.features?.filter(f => f.status !== 'done').map(f => 
  `- [ ] ${f.name}: ${f.description}`
).join('\n') || 'ไม่มี'}

### Constraints
- ใช้ TypeScript
- ใช้ Tailwind CSS
- ใช้ Zustand สำหรับ state management
`
    
    case 'handoff':
      return `# 📤 ${project.name} - Handoff Document

## สำหรับส่งต่อให้ทีม

### โครงสร้างโปรเจกต์
ดูใน ARCHITECTURE.md

### วิธีติดตั้ง
ดูใน INSTALL.md

### สถานะปัจจุบัน
- ${project.status}

### ฟีเจอร์ที่ทำเสร็จแล้ว
${req?.features?.filter(f => f.status === 'done').map(f => `- ✅ ${f.name}`).join('\n') || '- ยังไม่มี'}

### ฟีเจอร์ที่ต้องทำต่อ
${req?.features?.filter(f => f.status !== 'done').map(f => `- ⬜ ${f.name}`).join('\n') || '- ยังไม่มี'}
`
    
    default:
      return `# ${project.name}\n\nNo content generated.`
  }
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  currentStep: 0,
  wizardAnswers: [],
  
  createProject: (name, description) => {
    const newProject: Project = {
      id: uuidv4(),
      name,
      description,
      documents: [],
      status: 'planning',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    set((state) => ({
      projects: [...state.projects, newProject],
      currentProject: newProject,
      currentStep: 0,
      wizardAnswers: [],
    }))
  },
  
  setCurrentProject: (project) => set({ currentProject: project }),
  
  updateProjectStatus: (status) => {
    const { currentProject } = get()
    if (!currentProject) return
    
    const updated = { ...currentProject, status, updatedAt: new Date().toISOString() }
    set((state) => ({
      currentProject: updated,
      projects: state.projects.map(p => p.id === updated.id ? updated : p),
    }))
  },
  
  setWizardStep: (step) => set({ currentStep: step }),
  
  setWizardAnswer: (answer) => {
    set((state) => {
      const existing = state.wizardAnswers.findIndex(
        a => a.stepId === answer.stepId && a.questionId === answer.questionId
      )
      if (existing >= 0) {
        const newAnswers = [...state.wizardAnswers]
        newAnswers[existing] = answer
        return { wizardAnswers: newAnswers }
      }
      return { wizardAnswers: [...state.wizardAnswers, answer] }
    })
  },
  
  completeWizard: () => {
    const { currentProject, wizardAnswers } = get()
    if (!currentProject) return
    
    // Parse answers into requirement
    const getAnswer = (stepId: string, qId: string) => 
      wizardAnswers.find(a => a.stepId === stepId && a.questionId === qId)?.value
    
    const requirement: ProjectRequirement = {
      id: uuidv4(),
      projectName: currentProject.name,
      objective: getAnswer('overview', 'objective') as string || '',
      targetUsers: (getAnswer('users', 'who') as string[] || []),
      techStack: (getAnswer('tech', 'stack') as string[] || []),
      features: [],
      priority: getAnswer('overview', 'priority') as 'high' | 'medium' | 'low' || 'medium',
      deadline: getAnswer('timeline', 'deadline') as string || '',
      notes: getAnswer('overview', 'notes') as string || '',
      answers: wizardAnswers,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    
    const board: KanbanBoard = {
      id: uuidv4(),
      projectId: currentProject.id,
      columns: defaultColumns.map(c => ({ ...c, id: uuidv4() })),
    }
    
    const updated = {
      ...currentProject,
      requirement,
      board,
      updatedAt: new Date().toISOString(),
    }
    
    set((state) => ({
      currentProject: updated,
      projects: state.projects.map(p => p.id === updated.id ? updated : p),
    }))
  },
  
  addCard: (columnId, cardData) => {
    const { currentProject } = get()
    if (!currentProject?.board) return
    
    const newCard: KanbanCard = {
      ...cardData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    
    const updatedBoard = {
      ...currentProject.board,
      columns: currentProject.board.columns.map(col =>
        col.id === columnId
          ? { ...col, cards: [...col.cards, newCard] }
          : col
      ),
    }
    
    const updated = { ...currentProject, board: updatedBoard, updatedAt: new Date().toISOString() }
    set((state) => ({
      currentProject: updated,
      projects: state.projects.map(p => p.id === updated.id ? updated : p),
    }))
  },
  
  moveCard: (cardId, fromColumnId, toColumnId) => {
    const { currentProject } = get()
    if (!currentProject?.board) return
    
    let movedCard: KanbanCard | undefined
    
    const updatedColumns = currentProject.board.columns.map(col => {
      if (col.id === fromColumnId) {
        movedCard = col.cards.find(c => c.id === cardId)
        return { ...col, cards: col.cards.filter(c => c.id !== cardId) }
      }
      return col
    }).map(col => {
      if (col.id === toColumnId && movedCard) {
        return { ...col, cards: [...col.cards, { ...movedCard, updatedAt: new Date().toISOString() }] }
      }
      return col
    })
    
    const updatedBoard = { ...currentProject.board, columns: updatedColumns }
    const updated = { ...currentProject, board: updatedBoard, updatedAt: new Date().toISOString() }
    set((state) => ({
      currentProject: updated,
      projects: state.projects.map(p => p.id === updated.id ? updated : p),
    }))
  },

  reorderCard: (cardId, toColumnId, toIndex) => {
    const { currentProject } = get()
    if (!currentProject?.board) return

    let movedCard: KanbanCard | undefined

    // Remove card from wherever it is
    const columnsWithoutCard = currentProject.board.columns.map(col => {
      const found = col.cards.find(c => c.id === cardId)
      if (found) {
        movedCard = { ...found, updatedAt: new Date().toISOString() }
        return { ...col, cards: col.cards.filter(c => c.id !== cardId) }
      }
      return col
    })

    if (!movedCard) return

    // Insert at specific position in target column
    const updatedColumns = columnsWithoutCard.map(col => {
      if (col.id === toColumnId) {
        const newCards = [...col.cards]
        const insertAt = Math.min(toIndex, newCards.length)
        newCards.splice(insertAt, 0, movedCard!)
        return { ...col, cards: newCards }
      }
      return col
    })

    const updatedBoard = { ...currentProject.board, columns: updatedColumns }
    const updated = { ...currentProject, board: updatedBoard, updatedAt: new Date().toISOString() }
    set((state) => ({
      currentProject: updated,
      projects: state.projects.map(p => p.id === updated.id ? updated : p),
    }))
  },
  
  updateCard: (cardId, updates) => {
    const { currentProject } = get()
    if (!currentProject?.board) return
    
    const updatedColumns = currentProject.board.columns.map(col => ({
      ...col,
      cards: col.cards.map(card =>
        card.id === cardId
          ? { ...card, ...updates, updatedAt: new Date().toISOString() }
          : card
      ),
    }))
    
    const updatedBoard = { ...currentProject.board, columns: updatedColumns }
    const updated = { ...currentProject, board: updatedBoard, updatedAt: new Date().toISOString() }
    set((state) => ({
      currentProject: updated,
      projects: state.projects.map(p => p.id === updated.id ? updated : p),
    }))
  },
  
  deleteCard: (cardId) => {
    const { currentProject } = get()
    if (!currentProject?.board) return
    
    const updatedColumns = currentProject.board.columns.map(col => ({
      ...col,
      cards: col.cards.filter(c => c.id !== cardId),
    }))
    
    const updatedBoard = { ...currentProject.board, columns: updatedColumns }
    const updated = { ...currentProject, board: updatedBoard, updatedAt: new Date().toISOString() }
    set((state) => ({
      currentProject: updated,
      projects: state.projects.map(p => p.id === updated.id ? updated : p),
    }))
  },
  
  generateDocument: (type) => {
    const { currentProject } = get()
    if (!currentProject) return
    
    const content = generateDocContent(type, currentProject)
    const titles: Record<string, string> = {
      requirements: '📋 แผนงาน Requirements',
      architecture: '🏗️ สถาปัตยกรรมระบบ',
      roadmap: '🗺️ Development Roadmap',
      'ai-prompt': '🤖 AI Prompt สำหรับสั่งงาน',
      handoff: '📤 เอกสารส่งต่อ',
    }
    
    const doc: GeneratedDocument = {
      id: uuidv4(),
      projectId: currentProject.id,
      type,
      title: titles[type] || 'Document',
      content,
      format: 'markdown',
      createdAt: new Date().toISOString(),
    }
    
    const updated = {
      ...currentProject,
      documents: [...currentProject.documents, doc],
      updatedAt: new Date().toISOString(),
    }
    
    set((state) => ({
      currentProject: updated,
      projects: state.projects.map(p => p.id === updated.id ? updated : p),
    }))
  },
  
  getDocument: (docId) => {
    const { currentProject } = get()
    return currentProject?.documents.find(d => d.id === docId)
  },
  
  addFeature: (featureData) => {
    const { currentProject } = get()
    if (!currentProject?.requirement) return
    
    const feature: FeatureItem = {
      ...featureData,
      id: uuidv4(),
    }
    
    const updatedReq = {
      ...currentProject.requirement,
      features: [...currentProject.requirement.features, feature],
      updatedAt: new Date().toISOString(),
    }
    
    const updated = { ...currentProject, requirement: updatedReq, updatedAt: new Date().toISOString() }
    set((state) => ({
      currentProject: updated,
      projects: state.projects.map(p => p.id === updated.id ? updated : p),
    }))
  },
  
  updateFeatureStatus: (featureId, status) => {
    const { currentProject } = get()
    if (!currentProject?.requirement) return
    
    const updatedReq = {
      ...currentProject.requirement,
      features: currentProject.requirement.features.map(f =>
        f.id === featureId ? { ...f, status } : f
      ),
      updatedAt: new Date().toISOString(),
    }
    
    const updated = { ...currentProject, requirement: updatedReq, updatedAt: new Date().toISOString() }
    set((state) => ({
      currentProject: updated,
      projects: state.projects.map(p => p.id === updated.id ? updated : p),
    }))
  },
}))
