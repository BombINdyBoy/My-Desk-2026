import React, { useState, useRef, useEffect, useMemo } from 'react'
import { Bell, BellRing, Calendar, Clock, CheckCircle2, X } from 'lucide-react'
import { useRecordStore } from '../../core/store/recordStore'
import { useUIStore } from '../../core/store/uiStore'
import { format, isAfter, subDays, addDays, parseISO, isBefore } from 'date-fns'
import { th } from 'date-fns/locale'

interface NotificationItem {
  id: string
  title: string
  description?: string
  reminderTime: Date
  type: 'upcoming' | 'overdue'
  recordId: string
}

export function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { records } = useRecordStore()
  const { setActivePage, openRecordForm } = useUIStore()

  // Compute notifications from records with reminders (memoized)
  const notifications = useMemo(() => {
    const now = new Date()
    return records
      .filter(r => r.notification && r.reminderTime)
      .map(r => {
        const reminderDate = parseISO(r.reminderTime!)
        const type: 'upcoming' | 'overdue' = isAfter(reminderDate, now) ? 'upcoming' : 'overdue'
        return {
          id: r.id,
          title: r.title,
          description: r.description,
          reminderTime: reminderDate,
          type,
          recordId: r.id,
        }
      })
      .filter(n => {
        if (n.type === 'upcoming') {
          return isBefore(n.reminderTime, addDays(now, 7))
        }
        return isAfter(n.reminderTime, subDays(now, 1))
      })
      .sort((a, b) => a.reminderTime.getTime() - b.reminderTime.getTime())
  }, [records])

  const upcomingCount = notifications.filter(n => n.type === 'upcoming').length

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  const formatReminderTime = (date: Date) => {
    const now = new Date()
    const diffMs = date.getTime() - now.getTime()
    const diffHours = Math.round(diffMs / (1000 * 60 * 60))
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24))

    if (diffMs < 0) {
      // Overdue
      const absHours = Math.abs(diffHours)
      if (absHours < 1) return 'เมื่อสักครู่'
      if (absHours < 24) return `${absHours} ชม. ที่แล้ว`
      return `${Math.abs(diffDays)} วัน ที่แล้ว`
    }

    // Upcoming
    if (diffHours < 1) return 'อีกไม่นาน'
    if (diffHours < 24) return `อีก ${diffHours} ชม.`
    return `อีก ${diffDays} วัน`
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-xl transition-colors ${
          isOpen
            ? 'bg-primary-600/30 text-primary-300'
            : 'text-surface-400 hover:bg-surface-700 hover:text-white'
        }`}
        title="แจ้งเตือน"
      >
        {upcomingCount > 0 ? <BellRing size={16} /> : <Bell size={16} />}
        {upcomingCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-danger text-white text-[9px] font-bold rounded-full flex items-center justify-center">
            {upcomingCount > 9 ? '9+' : upcomingCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-hidden rounded-xl bg-surface-800 border border-surface-700 shadow-2xl z-50">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-surface-700">
            <div className="flex items-center gap-2">
              <Bell size={16} className="text-primary-400" />
              <span className="text-sm font-semibold text-white">แจ้งเตือน</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"
            >
              <X size={14} />
            </button>
          </div>

          {/* Notification list */}
          <div className="overflow-y-auto max-h-72">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <CheckCircle2 size={32} className="mx-auto text-surface-600 mb-2" />
                <p className="text-sm text-surface-400">ไม่มีแจ้งเตือน</p>
                <p className="text-xs text-surface-500 mt-1">ตั้งแจ้งเตือนในรายการเพื่อดูที่นี่</p>
              </div>
            ) : (
              <>
                {/* Overdue section */}
                {notifications.some(n => n.type === 'overdue') && (
                  <div>
                    <div className="px-4 py-1.5 bg-danger/10 border-b border-surface-700">
                      <span className="text-[10px] font-semibold text-danger uppercase tracking-wider">
                        เลยกำหนด
                      </span>
                    </div>
                    {notifications.filter(n => n.type === 'overdue').map(n => (
                      <button
                        key={n.id}
                        onClick={() => {
                          openRecordForm(undefined, n.recordId)
                          setIsOpen(false)
                        }}
                        className="w-full px-4 py-3 flex items-start gap-3 hover:bg-surface-700/50 transition-colors text-left border-b border-surface-700/50"
                      >
                        <div className="w-2 h-2 rounded-full bg-danger mt-2 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{n.title}</p>
                          {n.description && (
                            <p className="text-xs text-surface-400 truncate mt-0.5">{n.description}</p>
                          )}
                          <div className="flex items-center gap-1.5 mt-1">
                            <Clock size={10} className="text-danger" />
                            <span className="text-[10px] text-danger">{formatReminderTime(n.reminderTime)}</span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Upcoming section */}
                {notifications.some(n => n.type === 'upcoming') && (
                  <div>
                    <div className="px-4 py-1.5 bg-primary-500/10 border-b border-surface-700">
                      <span className="text-[10px] font-semibold text-primary-400 uppercase tracking-wider">
                        กำลังจะถึง
                      </span>
                    </div>
                    {notifications.filter(n => n.type === 'upcoming').map(n => (
                      <button
                        key={n.id}
                        onClick={() => {
                          openRecordForm(undefined, n.recordId)
                          setIsOpen(false)
                        }}
                        className="w-full px-4 py-3 flex items-start gap-3 hover:bg-surface-700/50 transition-colors text-left border-b border-surface-700/50"
                      >
                        <div className="w-2 h-2 rounded-full bg-primary-400 mt-2 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{n.title}</p>
                          {n.description && (
                            <p className="text-xs text-surface-400 truncate mt-0.5">{n.description}</p>
                          )}
                          <div className="flex items-center gap-1.5 mt-1">
                            <Calendar size={10} className="text-primary-400" />
                            <span className="text-[10px] text-primary-300">
                              {format(n.reminderTime, 'd MMM yyyy HH:mm', { locale: th })}
                            </span>
                            <span className="text-[10px] text-surface-500">
                              ({formatReminderTime(n.reminderTime)})
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2 border-t border-surface-700 bg-surface-800/50">
              <button
                onClick={() => {
                  setActivePage('notes')
                  setIsOpen(false)
                }}
                className="text-xs text-primary-400 hover:text-primary-300 transition-colors"
              >
                ดูทั้งหมด →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
