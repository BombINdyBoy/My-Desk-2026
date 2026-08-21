// ============================================
// Project Wizard & Kanban Types
// ============================================

// Wizard Step
export interface WizardStep {
  id: string
  title: string
  description: string
  category: 'overview' | 'users' | 'tech' | 'features' | 'design' | 'data' | 'timeline'
}

// Wizard Answer
export interface WizardAnswer {
  stepId: string
  questionId: string
  value: string | string[] | boolean
}

// Project Requirement (from Wizard)
export interface ProjectRequirement {
  id: string
  projectName: string
  objective: string
  targetUsers: string[]
  techStack: string[]
  features: FeatureItem[]
  priority: 'high' | 'medium' | 'low'
  deadline: string
  notes: string
  answers: WizardAnswer[]
  createdAt: string
  updatedAt: string
}

// Feature Item
export interface FeatureItem {
  id: string
  name: string
  description: string
  priority: 'must' | 'should' | 'could' | 'wont'
  status: 'todo' | 'in-progress' | 'done' | 'blocked'
  estimatedDays: number
  assignee?: string
}

// Workflow Node (for visualization)
export interface WorkflowNode {
  id: string
  type: 'start' | 'process' | 'decision' | 'end'
  label: string
  x: number
  y: number
  connections: string[]
}

// Kanban Board
export interface KanbanBoard {
  id: string
  projectId: string
  columns: KanbanColumn[]
}

// Kanban Column
export interface KanbanColumn {
  id: string
  title: string
  order: number
  cards: KanbanCard[]
}

// Kanban Card
export interface KanbanCard {
  id: string
  title: string
  description: string
  featureId?: string
  priority: 'high' | 'medium' | 'low'
  tags: string[]
  dueDate?: string
  assignee?: string
  createdAt: string
  updatedAt: string
}

// Generated Document
export interface GeneratedDocument {
  id: string
  projectId: string
  type: 'requirements' | 'architecture' | 'roadmap' | 'ai-prompt' | 'handoff'
  title: string
  content: string
  format: 'markdown' | 'json'
  createdAt: string
}

// Project State
export interface Project {
  id: string
  name: string
  description: string
  requirement?: ProjectRequirement
  board?: KanbanBoard
  documents: GeneratedDocument[]
  status: 'planning' | 'development' | 'testing' | 'deployed'
  createdAt: string
  updatedAt: string
}
