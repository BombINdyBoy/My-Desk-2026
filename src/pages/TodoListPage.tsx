// TodoListPage.tsx - สิ่งที่ต้องทำ
// ออกแบบง่ายๆ สำหรับทุกคน

import React, { useState, useMemo } from 'react'
import { useRecordStore } from '../core/store/recordStore'
import { useAuthStore } from '../core/store/authStore'
import { Record } from '../core/types/record'
import { 
  Plus, Check, Circle, Trash2, Edit3, Calendar,
  ChevronDown, ChevronUp, Star, Clock, Filter
} from 'lucide-react'

// ========== Types ==========
type TodoStatus = 'pending' | 'in_progress' | 'completed'
type TodoPriority = 'low' | 'medium' | 'high'

interface TodoItem {
  id: string
  title: string
  description?: string
  status: TodoStatus
  priority: TodoPriority
  dueDate?: string
  createdBy: string
  createdAt: string
}

// ========== Main Component ==========
export function TodoListPage() {
  const { records, addRecord, updateRecord, deleteRecord } = useRecordStore()
  const { user } = useAuthStore()
  
  const [showAddForm, setShowAddForm] = useState(false)
  const [filterStatus, setFilterStatus] = useState<TodoStatus | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)

  // ========== Compute Todos ==========
  const todos: TodoItem[] = useMemo(() => {
    return records
      .filter(r => r.category === 'task')
      .map(r => ({
        id: r.id,
        title: r.title,
        description: r.content,
        status: (r.isCompleted ? 'completed' : (r.progress && r.progress > 0 ? 'in_progress' : 'pending')) as TodoStatus,
        priority: (r.deadline ? (new Date(r.deadline) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) ? 'high' : 'medium') : 'low') as TodoPriority,
        dueDate: r.deadline,
        createdBy: r.createdBy || user?.name || 'ไม่ระบุ',
        createdAt: r.createdAt,
      }))
      .sort((a, b) => {
        // Sort by status (pending first), then by priority, then by date
        if (a.status !== b.status) {
          const statusOrder = { pending: 0, in_progress: 1, completed: 2 }
          return statusOrder[a.status] - statusOrder[b.status]
        }
        const priorityOrder = { high: 0, medium: 1, low: 2 }
        if (a.priority !== b.priority) {
          return priorityOrder[a.priority] - priorityOrder[b.priority]
        }
        if (a.dueDate && b.dueDate) {
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })
  }, [records, user])

  // ========== Filter Todos ==========
  const filteredTodos = useMemo(() => {
    let result = todos
    
    if (filterStatus !== 'all') {
      result = result.filter(t => t.status === filterStatus)
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(t => 
        t.title.toLowerCase().includes(query) ||
        t.description?.toLowerCase().includes(query)
      )
    }
    
    return result
  }, [todos, filterStatus, searchQuery])

  // ========== Stats ==========
  const stats = useMemo(() => {
    return {
      total: todos.length,
      pending: todos.filter(t => t.status === 'pending').length,
      inProgress: todos.filter(t => t.status === 'in_progress').length,
      completed: todos.filter(t => t.status === 'completed').length,
    }
  }, [todos])

  // ========== Handlers ==========
  const handleAddTodo = async (title: string, description: string, dueDate: string) => {
    if (!title.trim()) return
    
    await addRecord({
      title: title.trim(),
      description: description.trim(),
      category: 'task',
      deadline: dueDate || undefined,
      createdBy: user?.name || 'ไม่ระบุ',
    })
    
    setShowAddForm(false)
  }

  const handleToggleStatus = async (todo: TodoItem) => {
    const newStatus = todo.status === 'completed' ? 'pending' : 
                      todo.status === 'pending' ? 'in_progress' : 'completed'
    
    await updateRecord(todo.id, {
      isCompleted: newStatus === 'completed',
      progress: newStatus === 'in_progress' ? 50 : (newStatus === 'completed' ? 100 : 0),
    })
  }

  const handleDelete = async (id: string) => {
    if (confirm('ลบรายการนี้?')) {
      await deleteRecord(id)
    }
  }

  // ========== Render ==========
  return (
    <div className="h-full flex flex-col bg-surface-900">
      {/* Header */}
      <div className="p-4 border-b border-surface-700">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            ☑️ สิ่งที่ต้องทำ
          </h1>
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm transition-colors"
          >
            <Plus size={16} />
            เพิ่มรายการ
          </button>
        </div>
        
        {/* Stats */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          <div className="bg-surface-800 rounded-xl p-2 text-center border border-surface-700">
            <div className="text-lg font-bold text-white">{stats.total}</div>
            <div className="text-[10px] text-surface-400">ทั้งหมด</div>
          </div>
          <div className="bg-surface-800 rounded-xl p-2 text-center border border-surface-700">
            <div className="text-lg font-bold text-yellow-400">{stats.pending}</div>
            <div className="text-[10px] text-surface-400">รอดำเนินการ</div>
          </div>
          <div className="bg-surface-800 rounded-xl p-2 text-center border border-surface-700">
            <div className="text-lg font-bold text-blue-400">{stats.inProgress}</div>
            <div className="text-[10px] text-surface-400">กำลังทำ</div>
          </div>
          <div className="bg-surface-800 rounded-xl p-2 text-center border border-surface-700">
            <div className="text-lg font-bold text-green-400">{stats.completed}</div>
            <div className="text-[10px] text-surface-400">เสร็จแล้ว</div>
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="ค้นหารายการ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-3 py-2 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
          >
            <option value="all">ทั้งหมด</option>
            <option value="pending">รอดำเนินการ</option>
            <option value="in_progress">กำลังทำ</option>
            <option value="completed">เสร็จแล้ว</option>
          </select>
        </div>
      </div>

      {/* Todo List */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredTodos.length === 0 ? (
          <div className="text-center py-12">
            <Check size={48} className="mx-auto text-surface-600 mb-4" />
            <p className="text-surface-400">
              {filterStatus === 'all' ? 'ยังไม่มีรายการ' : 'ไม่มีรายการในหมวดนี้'}
            </p>
            <p className="text-sm text-surface-500 mt-2">กดปุ่ม "เพิ่มรายการ" เพื่อเริ่มต้น</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTodos.map(todo => (
              <TodoCard
                key={todo.id}
                todo={todo}
                onToggle={() => handleToggleStatus(todo)}
                onDelete={() => handleDelete(todo.id)}
                onEdit={() => setEditingId(todo.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add Todo Modal */}
      {showAddForm && (
        <AddTodoModal
          onClose={() => setShowAddForm(false)}
          onAdd={handleAddTodo}
        />
      )}
    </div>
  )
}

// ========== Todo Card Component ==========
function TodoCard({ 
  todo, 
  onToggle, 
  onDelete, 
  onEdit 
}: { 
  todo: TodoItem
  onToggle: () => void
  onDelete: () => void
  onEdit: () => void
}) {
  const priorityColors = {
    low: 'bg-surface-600',
    medium: 'bg-yellow-500',
    high: 'bg-red-500',
  }
  
  const statusIcons = {
    pending: <Circle size={20} className="text-surface-400" />,
    in_progress: <Clock size={20} className="text-blue-400" />,
    completed: <Check size={20} className="text-green-400" />,
  }

  const isOverdue = todo.dueDate && new Date(todo.dueDate) < new Date() && todo.status !== 'completed'

  return (
    <div className={`bg-surface-800 rounded-xl p-4 border transition-all ${
      todo.status === 'completed' 
        ? 'border-green-500/30 opacity-70' 
        : isOverdue 
          ? 'border-red-500/50' 
          : 'border-surface-700 hover:border-surface-600'
    }`}>
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={onToggle}
          className="mt-0.5 flex-shrink-0"
        >
          {statusIcons[todo.status]}
        </button>
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className={`font-medium ${todo.status === 'completed' ? 'line-through text-surface-400' : 'text-white'}`}>
            {todo.title}
          </div>
          {todo.description && (
            <div className="text-xs text-surface-400 mt-1 line-clamp-2">
              {todo.description}
            </div>
          )}
          <div className="flex items-center gap-2 mt-2">
            {/* Priority */}
            <div className={`w-2 h-2 rounded-full ${priorityColors[todo.priority]}`} />
            
            {/* Due Date */}
            {todo.dueDate && (
              <div className={`text-[10px] flex items-center gap-1 ${
                isOverdue ? 'text-red-400' : 'text-surface-400'
              }`}>
                <Calendar size={10} />
                {new Date(todo.dueDate).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}
              </div>
            )}
            
            {/* Created by */}
            <div className="text-[10px] text-surface-500">
              โดย {todo.createdBy}
            </div>
          </div>
        </div>
        
        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={onEdit}
            className="p-1.5 text-surface-400 hover:text-white hover:bg-surface-700 rounded-lg transition-colors"
          >
            <Edit3 size={14} />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 text-surface-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}

// ========== Add Todo Modal ==========
function AddTodoModal({ onClose, onAdd }: { onClose: () => void; onAdd: (title: string, description: string, dueDate: string) => void }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')

  const handleSubmit = () => {
    if (!title.trim()) return
    onAdd(title, description, dueDate)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-surface-800 rounded-2xl w-full max-w-md border border-surface-700">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-surface-700">
          <h2 className="text-lg font-bold text-white">เพิ่มรายการใหม่</h2>
          <button onClick={onClose} className="text-surface-400 hover:text-white">✕</button>
        </div>

        {/* Form */}
        <div className="p-4 space-y-4">
          {/* Title */}
          <div>
            <label className="text-xs text-surface-400 mb-1 block">ชื่องาน *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2 bg-surface-700 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
              placeholder="เช่น ซื้อของขวัญวันเกิด"
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-surface-400 mb-1 block">รายละเอียด (ถ้ามี)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 bg-surface-700 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500 resize-none"
              rows={2}
              placeholder="รายละเอียดเพิ่มเติม..."
            />
          </div>

          {/* Due Date */}
          <div>
            <label className="text-xs text-surface-400 mb-1 block">กำหนดส่ง (ถ้ามี)</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-4 py-2 bg-surface-700 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-surface-700 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-surface-700 hover:bg-surface-600 text-white rounded-xl text-sm transition-colors"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSubmit}
            disabled={!title.trim()}
            className="flex-1 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            เพิ่มรายการ
          </button>
        </div>
      </div>
    </div>
  )
}

export default TodoListPage
