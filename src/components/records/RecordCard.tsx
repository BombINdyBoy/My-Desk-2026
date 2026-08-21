import React from 'react'
import { Calendar, Wallet, FileText, Bell, Target, Check, MoreVertical } from 'lucide-react'
import { Record, RecordWithComputed } from '../../core/types/record'
import { useRecordStore } from '../../core/store/recordStore'
import { useUIStore } from '../../core/store/uiStore'
import { formatCurrency } from '../../core/utils/finance'
import { formatDateRange, formatTime, daysRemaining } from '../../core/utils/date'
import { useChallengeStore } from '../../core/store/challengeStore'
import { useUserStore } from '../../core/store/userStore'
import { filterEntriesByDate } from '../../core/utils/recordFilters'

interface RecordCardProps {
  record: Record
  showCheckbox?: boolean
  isSelected?: boolean
}

export const RecordCard = React.memo(function RecordCard({ record, showCheckbox = false, isSelected = false }: RecordCardProps) {
  const { getRecordWithComputed, toggleRecordSelection } = useRecordStore()
  const { openRecordForm, selectedFilters } = useUIStore()
  const { entries } = useChallengeStore()
  const { users } = useUserStore()
  
  const recordWithComputed = getRecordWithComputed(record)
  const { isMultiFunction, hasFinance, hasCalendar, hasPlan, hasReminder, hasNote } = recordWithComputed
  
  const handleClick = () => {
    if (showCheckbox) {
      toggleRecordSelection(record.id)
    } else {
      openRecordForm(record.category, record.id)
    }
  }

  const challengeEntries = filterEntriesByDate(entries.filter(entry => entry.eventId === record.id), selectedFilters)
  const challengeType = record.challengeType
  const total = challengeType === 'boolean'
    ? challengeEntries.filter(entry => entry.booleanValue).length
    : challengeEntries.reduce((sum, entry) => sum + (entry.numericValue || 0), 0)
  const progress = record.targetValue ? Math.min(100, total / record.targetValue * 100) : 0
  const byUser = users.map(user => {
    const userEntries = challengeEntries.filter(entry => entry.userId === user.id)
    const value = challengeType === 'boolean'
      ? userEntries.filter(entry => entry.booleanValue).length
      : userEntries.reduce((sum, entry) => sum + (entry.numericValue || 0), 0)
    return { user, value }
  }).filter(item => item.value > 0)
  
  return (
    <div
      className={`
        card-hover relative overflow-hidden
        ${isSelected ? 'ring-2 ring-primary-500' : ''}
      `}
      onClick={handleClick}
    >
      {/* Color bar */}
      <div 
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: record.color || '#6c5ce7' }}
      />
      
      {/* Checkbox */}
      {showCheckbox && (
        <div className="absolute top-3 right-3">
          <div className={`
            w-5 h-5 rounded border-2 flex items-center justify-center transition-all
            ${isSelected 
              ? 'bg-primary-600 border-primary-600' 
              : 'border-surface-500 hover:border-surface-400'
            }
          `}>
            {isSelected && <Check size={12} className="text-white" />}
          </div>
        </div>
      )}
      
      {/* Content */}
      <div className="pl-4">
        {/* Header */}
        <div className="flex items-start gap-3 mb-3">
          <span className="text-2xl">{record.icon || '📝'}</span>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-white truncate">{record.title}</h3>
            {record.description && (
              <p className="text-sm text-surface-400 truncate">{record.description}</p>
            )}
          </div>
        </div>
        
        {/* Multi-function indicators */}
        {isMultiFunction && (
          <div className="flex gap-2 mb-3">
            {hasCalendar && (
              <span className="badge bg-primary-600/20 text-primary-400">
                <Calendar size={12} className="inline mr-1" />
                ปฏิทิน
              </span>
            )}
            {hasFinance && (
              <span className="badge bg-success/20 text-success">
                <Wallet size={12} className="inline mr-1" />
                การเงิน
              </span>
            )}
            {hasPlan && (
              <span className="badge bg-secondary-600/20 text-secondary-400">
                <Target size={12} className="inline mr-1" />
                แผนงาน
              </span>
            )}
            {hasReminder && (
              <span className="badge bg-warning/20 text-warning">
                <Bell size={12} className="inline mr-1" />
                แจ้งเตือน
              </span>
            )}
            {hasNote && (
              <span className="badge bg-surface-600 text-surface-300">
                <FileText size={12} className="inline mr-1" />
                บันทึก
              </span>
            )}
          </div>
        )}
        
        {/* Function details */}
        <div className="space-y-2 text-sm">
          {challengeType && (
            <div className="p-3 rounded-xl bg-primary-600/10 border border-primary-500/20 space-y-2">
              <div className="flex items-center justify-between text-xs text-surface-300">
                <span>🎯 ความคืบหน้าภารกิจ</span>
                <span className="text-primary-300">{challengeType === 'boolean' ? `${total}/${record.targetValue || 0}` : `${total.toLocaleString()} / ${(record.targetValue || 0).toLocaleString()} ${record.challengeUnit || ''}`}</span>
              </div>
              <div className="w-full bg-surface-600 rounded-full h-2"><div className="bg-primary-500 h-2 rounded-full transition-all" style={{ width: `${progress}%` }} /></div>
              <div className="text-right text-xs font-semibold text-primary-300">{progress.toFixed(2)}%</div>
              {byUser.length > 0 && <div className="space-y-1 pt-1 border-t border-surface-700">{byUser.map(item => <div key={item.user.id} className="flex justify-between text-xs"><span>{item.user.avatar} {item.user.name}</span><span className="text-white">{item.value.toLocaleString()} {challengeType === 'currency' ? 'บาท' : record.challengeUnit || ''}</span></div>)}</div>}
              {challengeEntries.length > 0 && <div className="space-y-1 pt-1 border-t border-surface-700">{challengeEntries.slice(-5).map(entry => <div key={entry.id} className="flex justify-between text-[11px] text-surface-400"><span>{entry.entryDate}</span><span>{entry.booleanValue ? 'สำเร็จ' : `${(entry.numericValue || 0).toLocaleString()} ${record.challengeUnit || ''}`}</span></div>)}</div>}
            </div>
          )}
          {/* Finance */}
          {hasFinance && record.amount !== undefined && (
            <div className="flex items-center gap-2">
              <span className="text-surface-400">💰</span>
              <span className={record.financeType === 'income' ? 'finance-income' : 'finance-expense'}>
                {record.financeType === 'income' ? '+' : '-'}{formatCurrency(record.amount)}
              </span>
            </div>
          )}
          
          {/* Calendar */}
          {hasCalendar && record.startDate && record.endDate && (
            <div className="flex items-center gap-2">
              <span className="text-surface-400">📅</span>
              <span className="text-surface-300">
                {formatDateRange(record.startDate, record.endDate)}
              </span>
            </div>
          )}
          
          {/* Plan */}
          {hasPlan && record.progress !== undefined && (
            <div className="flex items-center gap-2">
              <span className="text-surface-400">📋</span>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-surface-300">Progress</span>
                  <span className="text-surface-400">{record.progress}%</span>
                </div>
                <div className="w-full bg-surface-600 rounded-full h-1.5">
                  <div 
                    className="bg-primary-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${record.progress}%` }}
                  />
                </div>
              </div>
            </div>
          )}
          
          {/* Reminder */}
          {hasReminder && record.reminderTime && (
            <div className="flex items-center gap-2">
              <span className="text-surface-400">🔔</span>
              <span className="text-surface-300">
                {formatTime(record.reminderTime)}
                {record.repeat !== 'none' && ` (ทำซ้ำ: ${record.repeat})`}
              </span>
            </div>
          )}
          
          {/* Note preview */}
          {hasNote && record.content && (
            <div className="flex items-start gap-2">
              <span className="text-surface-400">📝</span>
              <p className="text-surface-400 line-clamp-2">{record.content}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
})
