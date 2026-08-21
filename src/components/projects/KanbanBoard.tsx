import React, { useState, useRef, useCallback } from 'react'
import {
  Plus, Trash2, GripVertical, ArrowLeft, Sparkles,
  FileText, X
} from 'lucide-react'
import { useProjectStore } from '../../core/store/projectStore'
import { useUIStore } from '../../core/store/uiStore'
import { KanbanCard, KanbanColumn } from '../../core/types/project'

// ─── Drag state (shared via context-like pattern in parent) ────────────────
interface DragState {
  cardId: string
  fromColumnId: string
}

interface DropIndicator {
  columnId: string
  index: number // where the card would land (0 = top, n = bottom)
}

const priorityColors: Record<string, { dot: string; bg: string }> = {
  high: { dot: 'bg-rose-400', bg: 'bg-rose-500/10' },
  medium: { dot: 'bg-amber-400', bg: 'bg-amber-500/10' },
  low: { dot: 'bg-emerald-400', bg: 'bg-emerald-500/10' },
}

// ─── Card Item ─────────────────────────────────────────────────────────────
function CardItem({
  card,
  columnId,
  index,
  dragState,
  onDragStartCard,
  onDragEndCard,
  dropIndicator,
  totalCards,
}: {
  card: KanbanCard
  columnId: string
  index: number
  dragState: DragState | null
  onDragStartCard: (cardId: string, columnId: string) => void
  onDragEndCard: () => void
  dropIndicator: DropIndicator | null
  totalCards: number
}) {
  const { deleteCard, updateCard, reorderCard, currentProject } = useProjectStore()
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState(card.title)
  const [desc, setDesc] = useState(card.description)
  const cardRef = useRef<HTMLDivElement>(null)
  const priority = priorityColors[card.priority] || priorityColors.medium

  const isDragging = dragState?.cardId === card.id
  const isDropTarget =
    dropIndicator?.columnId === columnId && dropIndicator?.index === index
  const isDropAbove =
    dropIndicator?.columnId === columnId && dropIndicator?.index === index
  const isDropBelow =
    dropIndicator?.columnId === columnId &&
    dropIndicator?.index === index + 1 &&
    index === totalCards - 1

  const handleSave = () => {
    updateCard(card.id, { title, description: desc })
    setIsEditing(false)
  }

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('cardId', card.id)
    e.dataTransfer.setData('fromColumnId', columnId)
    e.dataTransfer.effectAllowed = 'move'
    // Set a transparent drag image so we can style the card ourselves
    const ghost = e.currentTarget.cloneNode(true) as HTMLElement
    ghost.style.width = `${(e.currentTarget as HTMLElement).offsetWidth}px`
    ghost.style.opacity = '0.85'
    ghost.style.transform = 'rotate(2deg)'
    ghost.style.position = 'absolute'
    ghost.style.top = '-9999px'
    document.body.appendChild(ghost)
    e.dataTransfer.setDragImage(ghost, 20, 20)
    setTimeout(() => document.body.removeChild(ghost), 0)
    onDragStartCard(card.id, columnId)
  }

  const handleDragEnd = () => {
    onDragEndCard()
  }

  const moveLeft = () => {
    if (!currentProject?.board) return
    const cols = [...currentProject.board.columns].sort((a, b) => a.order - b.order)
    const idx = cols.findIndex(c => c.id === columnId)
    if (idx > 0) reorderCard(card.id, cols[idx - 1].id, cols[idx - 1].cards.length)
  }

  const moveRight = () => {
    if (!currentProject?.board) return
    const cols = [...currentProject.board.columns].sort((a, b) => a.order - b.order)
    const idx = cols.findIndex(c => c.id === columnId)
    if (idx < cols.length - 1) reorderCard(card.id, cols[idx + 1].id, 0)
  }

  if (isEditing) {
    return (
      <div className="bg-surface-700 rounded-lg p-3 border border-primary-500/50">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="w-full bg-surface-600 rounded px-2 py-1 text-sm text-white mb-2 focus:outline-none focus:ring-1 focus:ring-primary-500"
          autoFocus
          onKeyDown={e => e.key === 'Enter' && handleSave()}
        />
        <textarea
          value={desc}
          onChange={e => setDesc(e.target.value)}
          className="w-full bg-surface-600 rounded px-2 py-1 text-xs text-surface-300 resize-none h-16 mb-2 focus:outline-none focus:ring-1 focus:ring-primary-500"
          placeholder="คำอธิบาย..."
        />
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            {(['high', 'medium', 'low'] as const).map(p => (
              <button
                key={p}
                onClick={() => updateCard(card.id, { priority: p })}
                className={`w-5 h-5 rounded-full ${priorityColors[p].dot} ${card.priority === p ? 'ring-2 ring-white' : 'opacity-50'}`}
              />
            ))}
          </div>
          <div className="flex-1" />
          <button onClick={() => setIsEditing(false)} className="text-xs text-surface-400 hover:text-white">ยกเลิก</button>
          <button onClick={handleSave} className="text-xs text-primary-400 hover:text-primary-300 font-medium">บันทึก</button>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Drop indicator line ABOVE this card */}
      {isDropTarget && (
        <div className="relative h-1 mx-1">
          <div className="absolute inset-0 rounded-full bg-primary-400 shadow-[0_0_8px_rgba(168,85,247,0.6)]" />
          <div className="absolute -left-1 -top-1 w-3 h-3 rounded-full bg-primary-400 shadow-[0_0_6px_rgba(168,85,247,0.8)]" />
        </div>
      )}

      <div
        ref={cardRef}
        draggable
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onClick={() => setIsEditing(true)}
        className={`group/card bg-surface-700 rounded-lg p-3 cursor-pointer
                    hover:bg-surface-650 border transition-all duration-200
                    ${isDragging
                      ? 'opacity-40 scale-95 border-primary-500/50 shadow-lg shadow-primary-500/20 rotate-1'
                      : 'border-surface-600/50 hover:border-surface-500'
                    }`}
      >
        <div className="flex items-start gap-2">
          <GripVertical size={14} className="text-surface-600 opacity-0 group-hover/card:opacity-100 transition-opacity mt-0.5 flex-shrink-0 cursor-grab" />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white font-medium leading-snug">{card.title}</p>
            {card.description && (
              <p className="text-xs text-surface-400 mt-1 line-clamp-2">{card.description}</p>
            )}
            <div className="flex items-center gap-2 mt-2">
              <div className={`w-2 h-2 rounded-full ${priority.dot}`} />
              <span className="text-[10px] text-surface-500">
                {card.priority === 'high' ? 'สูง' : card.priority === 'medium' ? 'กลาง' : 'ต่ำ'}
              </span>
              <div className="flex-1" />
              <button
                onClick={(e) => { e.stopPropagation(); moveLeft() }}
                className="text-[10px] text-surface-600 hover:text-surface-300 px-1 opacity-0 group-hover/card:opacity-100 transition-opacity"
                title="ย้ายซ้าย"
              >←</button>
              <button
                onClick={(e) => { e.stopPropagation(); moveRight() }}
                className="text-[10px] text-surface-600 hover:text-surface-300 px-1 opacity-0 group-hover/card:opacity-100 transition-opacity"
                title="ย้ายขวา"
              >→</button>
              <button
                onClick={(e) => { e.stopPropagation(); deleteCard(card.id) }}
                className="text-surface-600 hover:text-rose-400 opacity-0 group-hover/card:opacity-100 transition-opacity"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

// ─── Column Component ──────────────────────────────────────────────────────
function ColumnComponent({
  column,
  dragState,
  onDragStartCard,
  onDragEndCard,
  dropIndicator,
  setDropIndicator,
}: {
  column: KanbanColumn
  dragState: DragState | null
  onDragStartCard: (cardId: string, columnId: string) => void
  onDragEndCard: () => void
  dropIndicator: DropIndicator | null
  setDropIndicator: (indicator: DropIndicator | null) => void
}) {
  const { addCard, reorderCard } = useProjectStore()
  const [isAdding, setIsAdding] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleAddCard = () => {
    if (!newTitle.trim()) return
    addCard(column.id, {
      title: newTitle.trim(),
      description: '',
      priority: 'medium',
      tags: [],
    })
    setNewTitle('')
    setIsAdding(false)
  }

  // Compute drop index from mouse Y position
  const computeDropIndex = useCallback(
    (e: React.DragEvent) => {
      const container = containerRef.current
      if (!container) return 0

      const cardElements = Array.from(
        container.querySelectorAll<HTMLElement>('[data-card-id]')
      )

      if (cardElements.length === 0) return 0

      const mouseY = e.clientY

      for (let i = 0; i < cardElements.length; i++) {
        const rect = cardElements[i].getBoundingClientRect()
        const midY = rect.top + rect.height / 2
        if (mouseY < midY) return i
      }

      // Below all cards → insert at end
      return cardElements.length
    },
    []
  )

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'

    const index = computeDropIndex(e)
    setDropIndicator({ columnId: column.id, index })
  }

  const handleDragLeave = (e: React.DragEvent) => {
    // Only clear if we're actually leaving the column container
    const related = e.relatedTarget as HTMLElement | null
    if (related && containerRef.current?.contains(related)) return
    if (dropIndicator?.columnId === column.id) {
      setDropIndicator(null)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const cardId = e.dataTransfer.getData('cardId')
    const fromColumnId = e.dataTransfer.getData('fromColumnId')

    if (!cardId) return

    const toIndex = computeDropIndex(e)
    // Adjust index if moving within the same column from above
    const adjustedIndex =
      fromColumnId === column.id
        ? toIndex
        : toIndex

    reorderCard(cardId, column.id, adjustedIndex)
    setDropIndicator(null)
  }

  const isDropTargetColumn = dropIndicator?.columnId === column.id

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`flex flex-col rounded-xl border min-w-[260px] max-w-[300px] flex-shrink-0 transition-all duration-200
        ${isDropTargetColumn && dragState
          ? 'bg-primary-500/5 border-primary-500/30 shadow-[0_0_20px_rgba(168,85,247,0.1)]'
          : 'bg-surface-800/50 border-surface-700/30'
        }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-surface-700/30">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-surface-300">{column.title}</h3>
          <span className={`text-xs px-1.5 py-0.5 rounded transition-colors duration-200
            ${isDropTargetColumn && dragState
              ? 'text-primary-400 bg-primary-500/20'
              : 'text-surface-500 bg-surface-700/50'
            }`}>
            {column.cards.length}
          </span>
        </div>
        <button
          onClick={() => { setIsAdding(true); setTimeout(() => inputRef.current?.focus(), 0) }}
          className="p-1 text-surface-500 hover:text-primary-400 rounded transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Cards */}
      <div ref={containerRef} className="flex-1 p-2 space-y-2 overflow-y-auto max-h-[calc(100vh-280px)]">
        {column.cards.map((card, index) => (
          <div key={card.id} data-card-id={card.id}>
            <CardItem
              card={card}
              columnId={column.id}
              index={index}
              dragState={dragState}
              onDragStartCard={onDragStartCard}
              onDragEndCard={onDragEndCard}
              dropIndicator={dropIndicator}
              totalCards={column.cards.length}
            />
          </div>
        ))}

        {/* Bottom drop indicator when dragging over empty column or past all cards */}
        {isDropTargetColumn && dragState && dropIndicator?.index === column.cards.length && (
          <div className="relative h-1 mx-1">
            <div className="absolute inset-0 rounded-full bg-primary-400 shadow-[0_0_8px_rgba(168,85,247,0.6)]" />
            <div className="absolute -right-1 -top-1 w-3 h-3 rounded-full bg-primary-400 shadow-[0_0_6px_rgba(168,85,247,0.8)]" />
          </div>
        )}

        {/* Empty state — show prominent drop zone when dragging */}
        {column.cards.length === 0 && !isAdding && (
          <div className={`text-center py-8 rounded-lg border-2 border-dashed transition-all duration-200
            ${isDropTargetColumn && dragState
              ? 'border-primary-400/50 bg-primary-500/10 text-primary-400'
              : 'border-surface-700/30 text-surface-600'
            }`}
          >
            {isDropTargetColumn && dragState ? (
              <div className="flex flex-col items-center gap-1">
                <Plus size={20} className="text-primary-400 animate-pulse" />
                <span className="text-xs font-medium">วางบัตรที่นี่</span>
              </div>
            ) : (
              <span className="text-xs">ลากบัตรมาวางที่นี่</span>
            )}
          </div>
        )}

        {/* Add Card */}
        {isAdding && (
          <div className="bg-surface-700 rounded-lg p-3 border border-primary-500/30">
            <input
              ref={inputRef}
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleAddCard()
                if (e.key === 'Escape') { setIsAdding(false); setNewTitle('') }
              }}
              placeholder="ชื่อบัตร..."
              className="w-full bg-surface-600 rounded px-2 py-1.5 text-sm text-white placeholder-surface-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
            <div className="flex gap-2 mt-2">
              <button onClick={handleAddCard} className="text-xs px-3 py-1 bg-primary-600 text-white rounded hover:bg-primary-700">เพิ่ม</button>
              <button onClick={() => { setIsAdding(false); setNewTitle('') }} className="text-xs px-3 py-1 text-surface-400 hover:text-white">ยกเลิก</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main Kanban Board ─────────────────────────────────────────────────────
export function KanbanBoard() {
  const { currentProject } = useProjectStore()
  const { setActivePage } = useUIStore()
  const [dragState, setDragState] = useState<DragState | null>(null)
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null)

  const handleDragStartCard = useCallback((cardId: string, columnId: string) => {
    setDragState({ cardId, fromColumnId: columnId })
  }, [])

  const handleDragEndCard = useCallback(() => {
    setDragState(null)
    setDropIndicator(null)
  }, [])

  if (!currentProject?.board) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <div className="text-4xl mb-4">📋</div>
        <p className="text-surface-400 mb-4">ยังไม่มี Kanban Board</p>
        <button
          onClick={() => setActivePage('projects')}
          className="text-primary-400 hover:text-primary-300 text-sm"
        >
          ← กลับไปหน้าโปรเจกต์
        </button>
      </div>
    )
  }

  const sortedColumns = [...currentProject.board.columns].sort((a, b) => a.order - b.order)

  return (
    <div
      className="h-full flex flex-col"
      onDragEnd={handleDragEndCard}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActivePage('projects')}
            className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2 className="text-lg font-bold text-white">{currentProject.name}</h2>
            <p className="text-xs text-surface-500">Kanban Board</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActivePage('documents')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-surface-700 hover:bg-surface-600
                       text-surface-300 hover:text-white rounded-lg transition-colors"
          >
            <FileText size={14} /> เอกสาร
          </button>
          <button
            onClick={() => setActivePage('wizard')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-primary-600/20 hover:bg-primary-600/30
                       text-primary-400 hover:text-primary-300 rounded-lg transition-colors"
          >
            <Sparkles size={14} /> แก้ไข Wizard
          </button>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="flex-1 flex gap-4 overflow-x-auto pb-4">
        {sortedColumns.map(column => (
          <ColumnComponent
            key={column.id}
            column={column}
            dragState={dragState}
            onDragStartCard={handleDragStartCard}
            onDragEndCard={handleDragEndCard}
            dropIndicator={dropIndicator}
            setDropIndicator={setDropIndicator}
          />
        ))}
      </div>
    </div>
  )
}
