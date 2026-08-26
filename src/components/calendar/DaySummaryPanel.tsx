// DaySummaryPanel.tsx — สรุปกิจกรรม + Quick Actions สำหรับวันที่เลือก
// แสดงเมื่อคลิกวันที่ไม่มี event/goal (แทน EmptyDateModal เดิม)

import React, { useMemo } from 'react'
import { 
  TrendingUp, TrendingDown, Wallet, Calendar, StickyNote, 
  CheckSquare, Target, X, ArrowRight, Plus
} from 'lucide-react'
import { useRecordStore } from '../../core/store/recordStore'
import { useUIStore } from '../../core/store/uiStore'
import { useAuthStore } from '../../core/store/authStore'
import { Record as AppRecord } from '../../core/types/record'
import { formatDateShort } from '../../core/utils/date'

interface DaySummaryPanelProps {
  date: Date
  onClose: () => void
  position?: 'right' | 'bottom'
}

export function DaySummaryPanel({ date, onClose, position = 'right' }: DaySummaryPanelProps) {
  const { records } = useRecordStore()
  const { openRecordForm, setSelectedDate } = useUIStore()
  const { user } = useAuthStore()

  // Get records for this day
  const dayRecords = useMemo(() => {
    const dateStr = date.toISOString().split('T')[0]
    return records.filter(r => {
      if (!r.startDate) return false
      return r.startDate.startsWith(dateStr)
    })
  }, [records, date])

  // Calculate summary
  const summary = useMemo(() => {
    let income = 0
    let expense = 0
    let notes = 0
    let tasks = 0
    let events = 0

    dayRecords.forEach(r => {
      if (r.category === 'finance') {
        if (r.financeType === 'income') income += r.amount || 0
        else if (r.financeType === 'expense') expense += r.amount || 0
      } else if (r.category === 'note') notes++
      else if (r.category === 'task') tasks++
      else if (r.category === 'event') events++
    })

    return { income, expense, balance: income - expense, notes, tasks, events, total: dayRecords.length }
  }, [dayRecords])

  // Quick Actions
  const quickActions = [
    { 
      id: 'expense', 
      label: '💸 บันทึกรายจ่าย', 
      color: 'border-red-500/30 bg-red-500/10 hover:bg-red-500/20',
      icon: <TrendingDown size={20} className="text-red-400" />,
      action: () => { setSelectedDate(date); openRecordForm('finance') }
    },
    { 
      id: 'income', 
      label: '💰 บันทึกรายรับ', 
      color: 'border-green-500/30 bg-green-500/10 hover:bg-green-500/20',
      icon: <TrendingUp size={20} className="text-green-400" />,
      action: () => { setSelectedDate(date); openRecordForm('finance') }
    },
    { 
      id: 'note', 
      label: '📝 จดบันทึก', 
      color: 'border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20',
      icon: <StickyNote size={20} className="text-amber-400" />,
      action: () => { setSelectedDate(date); openRecordForm('note') }
    },
    { 
      id: 'task', 
      label: '☑️ สร้างงาน', 
      color: 'border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20',
      icon: <CheckSquare size={20} className="text-emerald-400" />,
      action: () => { setSelectedDate(date); openRecordForm('task') }
    },
    { 
      id: 'event', 
      label: '📅 สร้างนัดหมาย', 
      color: 'border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20',
      icon: <Calendar size={20} className="text-cyan-400" />,
      action: () => { setSelectedDate(date); openRecordForm('event') }
    },
    { 
      id: 'goal', 
      label: '🎯 สร้างเป้าหมาย', 
      color: 'border-primary-500/30 bg-primary-600/10 hover:bg-primary-600/20',
      icon: <Target size={20} className="text-primary-400" />,
      action: () => { setSelectedDate(date); openRecordForm('goal') }
    },
  ]

  return (
    <div className="bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl overflow-hidden w-80">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-700 bg-surface-800/80">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            📅 {formatDateShort(date)}
          </h3>
          <p className="text-[10px] text-surface-400 mt-0.5">
            {dayRecords.length > 0 ? `${dayRecords.length} รายการ` : 'ไม่มีรายการ'}
          </p>
        </div>
        <button 
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      {/* Summary (if has records) */}
      {dayRecords.length > 0 && (
        <div className="px-4 py-3 border-b border-surface-700 bg-surface-800/50">
          <div className="grid grid-cols-3 gap-2">
            {summary.income > 0 && (
              <div className="text-center">
                <div className="text-[10px] text-surface-400">📈 รายรับ</div>
                <div className="text-sm font-bold text-green-400">฿{summary.income.toLocaleString()}</div>
              </div>
            )}
            {summary.expense > 0 && (
              <div className="text-center">
                <div className="text-[10px] text-surface-400">📉 รายจ่าย</div>
                <div className="text-sm font-bold text-red-400">฿{summary.expense.toLocaleString()}</div>
              </div>
            )}
            <div className="text-center">
              <div className="text-[10px] text-surface-400">💰 คงเหลือ</div>
              <div className={`text-sm font-bold ${summary.balance >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
                ฿{summary.balance.toLocaleString()}
              </div>
            </div>
          </div>
          
          {/* Mini record list */}
          <div className="mt-2 space-y-1 max-h-24 overflow-y-auto">
            {dayRecords.slice(0, 3).map(r => (
              <div key={r.id} className="flex items-center gap-2 text-xs">
                <span className="w-4 text-center">{r.icon || getCategoryIcon(r.category)}</span>
                <span className="text-surface-300 truncate flex-1">{r.title}</span>
                {r.amount !== undefined && (
                  <span className={r.financeType === 'income' ? 'text-green-400' : 'text-red-400'}>
                    {r.financeType === 'income' ? '+' : '-'}฿{r.amount.toLocaleString()}
                  </span>
                )}
              </div>
            ))}
            {dayRecords.length > 3 && (
              <div className="text-[10px] text-surface-500 text-center">
                +{dayRecords.length - 3} รายการเพิ่มเติม
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="px-4 py-3">
        <div className="text-[10px] text-surface-500 mb-2">⚡ Quick Actions</div>
        <div className="grid grid-cols-2 gap-2">
          {quickActions.map(action => (
            <button
              key={action.id}
              onClick={action.action}
              className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all ${action.color}`}
            >
              {action.icon}
              <span className="text-xs font-medium text-white">{action.label.replace(/^.+\\s/, '')}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Footer hint */}
      <div className="px-4 py-2 border-t border-surface-700 text-[10px] text-surface-500 text-center">
        💡 หรือพิมพ์ใน Command Bar (Ctrl+K)
      </div>
    </div>
  )
}

// Helper: Get category icon
function getCategoryIcon(category: string): string {
  const icons: { [key: string]: string } = {
    finance: '💰',
    note: '📝',
    task: '☑️',
    event: '📅',
    goal: '🎯',
    reminder: '🔔',
  }
  return icons[category] || '📌'
}

export default DaySummaryPanel
