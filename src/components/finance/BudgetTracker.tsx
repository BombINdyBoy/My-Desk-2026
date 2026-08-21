import React, { useState, useEffect } from 'react'
import { Target, Edit3, Check, X, AlertTriangle, TrendingDown } from 'lucide-react'
import { useRecordStore } from '../../core/store/recordStore'
import { formatCurrency } from '../../core/utils/finance'
import { startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns'

interface BudgetItem {
  category: string
  label: string
  icon: string
  monthlyLimit: number
}

const DEFAULT_CATEGORIES: Omit<BudgetItem, 'monthlyLimit'>[] = [
  { category: 'food', label: 'อาหาร', icon: '🍽️' },
  { category: 'transport', label: 'ขนส่ง', icon: '🚗' },
  { category: 'entertainment', label: 'บันเทิง', icon: '🎬' },
  { category: 'shopping', label: 'ช้อปปิ้ง', icon: '🛒' },
  { category: 'bills', label: 'บิล/ค่าใช้จ่าย', icon: '📄' },
  { category: 'other', label: 'อื่นๆ', icon: '📦' },
]

const STORAGE_KEY = 'budget:monthlyLimits'

function loadBudgets(): BudgetItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as BudgetItem[]
      // Merge with defaults to ensure new categories are always present
      return DEFAULT_CATEGORIES.map(def => {
        const existing = parsed.find(p => p.category === def.category)
        return { ...def, monthlyLimit: existing?.monthlyLimit ?? 0 }
      })
    }
  } catch { /* ignore */ }
  return DEFAULT_CATEGORIES.map(c => ({ ...c, monthlyLimit: 0 }))
}

function saveBudgets(items: BudgetItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

export function BudgetTracker() {
  const { records } = useRecordStore()
  const [budgets, setBudgets] = useState<BudgetItem[]>(loadBudgets)
  const [editingCategory, setEditingCategory] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  // Current month range
  const now = new Date()
  const monthStart = startOfMonth(now)
  const monthEnd = endOfMonth(now)

  // Spending this month, grouped by tags (budget category)
  const monthlySpending: Record<string, number> = {}
  records
    .filter(r => {
      if (r.financeType !== 'expense' || !r.startDate) return false
      try {
        const date = parseISO(r.startDate)
        return isWithinInterval(date, { start: monthStart, end: monthEnd })
      } catch {
        return false
      }
    })
    .forEach(r => {
      // Use tags to determine budget category, fallback to 'other'
      const tags = r.tags ? r.tags.split(',').map(t => t.trim().toLowerCase()) : []
      let matched = false
      for (const b of budgets) {
        if (tags.includes(b.category) || tags.includes(b.label)) {
          monthlySpending[b.category] = (monthlySpending[b.category] || 0) + (r.amount || 0)
          matched = true
          break
        }
      }
      if (!matched) {
        monthlySpending['other'] = (monthlySpending['other'] || 0) + (r.amount || 0)
      }
    })

  const totalBudget = budgets.reduce((s, b) => s + b.monthlyLimit, 0)
  const totalSpent = Object.values(monthlySpending).reduce((s, v) => s + v, 0)

  const startEditing = (category: string, current: number) => {
    setEditingCategory(category)
    setEditValue(current > 0 ? String(current) : '')
  }

  const saveEdit = (category: string) => {
    const val = parseFloat(editValue)
    const updated = budgets.map(b =>
      b.category === category ? { ...b, monthlyLimit: isNaN(val) ? 0 : val } : b
    )
    setBudgets(updated)
    saveBudgets(updated)
    setEditingCategory(null)
  }

  const cancelEdit = () => {
    setEditingCategory(null)
    setEditValue('')
  }

  return (
    <div className="card">
      <div className="flex items-center gap-3 mb-4">
        <Target className="text-primary-400" size={20} />
        <h2 className="text-lg font-semibold text-white">งบประมาณรายเดือน</h2>
        <span className="text-xs text-surface-400 ml-auto">
          {now.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })}
        </span>
      </div>

      {/* Total summary */}
      {totalBudget > 0 && (
        <div className="mb-4 p-3 rounded-xl bg-surface-700/50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-surface-300">ใช้ไปทั้งหมด</span>
            <span className={`text-sm font-semibold ${totalSpent > totalBudget ? 'text-danger' : 'text-success'}`}>
              {formatCurrency(totalSpent)} / {formatCurrency(totalBudget)}
            </span>
          </div>
          <div className="w-full bg-surface-600 rounded-full h-2.5">
            <div
              className={`h-2.5 rounded-full transition-all ${
                totalSpent > totalBudget ? 'bg-danger' : totalSpent > totalBudget * 0.8 ? 'bg-warning' : 'bg-success'
              }`}
              style={{ width: `${Math.min(100, (totalSpent / totalBudget) * 100)}%` }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-[10px] text-surface-500">
              {Math.round((totalSpent / totalBudget) * 100)}% ของงบ
            </span>
            <span className="text-[10px] text-surface-500">
              เหลือ {formatCurrency(Math.max(0, totalBudget - totalSpent))}
            </span>
          </div>
        </div>
      )}

      {/* Category budgets */}
      <div className="space-y-3">
        {budgets.map(b => {
          const spent = monthlySpending[b.category] || 0
          const hasLimit = b.monthlyLimit > 0
          const percent = hasLimit ? (spent / b.monthlyLimit) * 100 : 0
          const isEditing = editingCategory === b.category
          const isOver = hasLimit && spent > b.monthlyLimit
          const isWarning = hasLimit && percent > 80 && !isOver

          return (
            <div key={b.category} className="flex items-center gap-3">
              {/* Icon + Label */}
              <div className="flex items-center gap-2 w-32 shrink-0">
                <span className="text-lg">{b.icon}</span>
                <span className="text-sm text-surface-300">{b.label}</span>
              </div>

              {/* Progress bar */}
              <div className="flex-1 min-w-0">
                {hasLimit ? (
                  <>
                    <div className="w-full bg-surface-600 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          isOver ? 'bg-danger' : isWarning ? 'bg-warning' : 'bg-primary-500'
                        }`}
                        style={{ width: `${Math.min(100, percent)}%` }}
                      />
                    </div>
                    <div className="flex justify-between mt-0.5">
                      <span className="text-[10px] text-surface-500">
                        {formatCurrency(spent)}
                      </span>
                      <span className={`text-[10px] ${isOver ? 'text-danger' : 'text-surface-500'}`}>
                        {isOver && <AlertTriangle size={10} className="inline mr-0.5" />}
                        {formatCurrency(b.monthlyLimit)}
                      </span>
                    </div>
                  </>
                ) : (
                  <span className="text-xs text-surface-500">ยังไม่ตั้งงบ</span>
                )}
              </div>

              {/* Edit button */}
              <div className="w-16 shrink-0 text-right">
                {isEditing ? (
                  <div className="flex items-center gap-1 justify-end">
                    <input
                      type="number"
                      value={editValue}
                      onChange={e => setEditValue(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') saveEdit(b.category)
                        if (e.key === 'Escape') cancelEdit()
                      }}
                      className="w-20 px-2 py-1 text-xs bg-surface-700 border border-surface-600 rounded text-white focus:outline-none focus:ring-1 focus:ring-primary-500"
                      placeholder="0"
                      autoFocus
                    />
                    <button onClick={() => saveEdit(b.category)} className="p-1 text-success hover:text-success/80">
                      <Check size={14} />
                    </button>
                    <button onClick={cancelEdit} className="p-1 text-surface-400 hover:text-white">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => startEditing(b.category, b.monthlyLimit)}
                    className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"
                    title="ตั้งงบประมาณ"
                  >
                    <Edit3 size={14} />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Tip */}
      <p className="text-[10px] text-surface-500 mt-4">
        💡 ตั้งแท็กในรายการบันทึกให้ตรงกับหมวดหมู่ (เช่น "food", "transport") เพื่อให้ระบบคำนวณอัตโนมัติ
      </p>
    </div>
  )
}
