import React from 'react'
import { X, Target, Plus, Calendar, Ban } from 'lucide-react'
import { Record } from '../../core/types/record'
import { formatDateShort } from '../../core/utils/date'
import { recordIsActiveOnDate } from '../../core/utils/recordFilters'

export type ActionChoice = 'achieve' | 'add' | 'adjust' | 'disable' | 'edit' | 'delete'

interface ActionChoiceModalProps {
  isOpen: boolean
  date: Date | null
  events: Record[]
  onSelect: (action: ActionChoice, record?: Record) => void
  onClose: () => void
  canManage?: boolean
}

const actions = [
  {
    id: 'achieve' as ActionChoice,
    icon: <Target size={20} />,
    label: 'พิชิตเป้าหมาย',
    description: 'อัปเดตความคืบหน้าหรือบันทึกว่าทำสำเร็จแล้ว',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30',
  },
  {
    id: 'add' as ActionChoice,
    icon: <Plus size={20} />,
    label: 'เพิ่มรายการใหม่',
    description: 'สร้างรายการใหม่ในวันนี้',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/30',
  },
  {
    id: 'adjust' as ActionChoice,
    icon: <Calendar size={20} />,
    label: 'ปรับตารางเวลา',
    description: 'เลื่อนหรือแก้ไขเหตุการณ์ที่คาบเกี่ยวทับซ้อน',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30',
  },
  {
    id: 'disable' as ActionChoice,
    icon: <Ban size={20} />,
    label: 'ยกเลิกวันนี้',
    description: 'ยกเลิกวันนี้ออกจากอีเว้นต์ (หากมีนัดหมายอื่นแทรก)',
    color: 'text-rose-400',
    bg: 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30',
  },
]

export function ActionChoiceModal({ isOpen, date, events, onSelect, onClose, canManage = false }: ActionChoiceModalProps) {
  if (!isOpen || !date || events.length === 0) return null

  const dateStr = formatDateShort(date)
  const hasActiveEvent = events.some(event => recordIsActiveOnDate(event, date))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div>
            <h3 className="text-lg font-semibold text-white">{hasActiveEvent ? 'วันที่มีอีเว้นต์อยู่แล้ว' : 'อีเว้นต์ไม่ทำงานวันนี้'}</h3>
            <p className="text-sm text-surface-400 mt-1">{dateStr} • มี {events.length} รายการ</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Existing events preview */}
        <div className="px-5 pb-3">
          <div className="space-y-1.5">
            {events.map(event => (
              <div key={event.id} className="flex items-center gap-2 px-3 py-2 bg-surface-700/50 rounded-lg">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: event.color || '#6c5ce7' }} />
                <span className="text-sm text-surface-200 truncate flex-1">
                  {event.icon || '📅'} {event.title}
                </span>
                {event.amount !== undefined && (
                  <span className="text-xs text-surface-500">฿{event.amount.toLocaleString()}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Action choices */}
        <div className="px-5 pb-5 space-y-2">
          {!hasActiveEvent && (
            <div className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              วันนี้อยู่ในกรอบเวลา แต่ถูกปิดไว้ จึงยังบันทึกภารกิจไม่ได้
            </div>
          )}
          <p className="text-xs text-surface-500 mb-2">เลือกสิ่งที่ต้องการทำ:</p>
          {actions.filter(action => action.id !== 'disable' && (action.id !== 'achieve' || hasActiveEvent)).map(action => (
            <button
              key={action.id}
              onClick={() => {
                if (action.id === 'adjust' && events.length === 1) {
                  onSelect(action.id, events[0])
                } else {
                  onSelect(action.id)
                }
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200 text-left ${action.bg}`}
            >
              <span className={action.color}>{action.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white">{action.label}</div>
                <div className="text-xs text-surface-400">{action.description}</div>
              </div>
            </button>
          ))}
          {canManage && (
            <>
              <button onClick={() => onSelect('edit')} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-500/30 bg-slate-500/10 hover:bg-slate-500/20 text-left">
                <span className="text-slate-300">✎</span><span className="text-sm text-white">แก้ไขอีเว้นต์</span>
              </button>
              <button onClick={() => onSelect('delete')} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-left">
                <span className="text-rose-300">🗑</span><span className="text-sm text-white">ลบรายการ</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
