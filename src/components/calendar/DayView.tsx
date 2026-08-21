import React from 'react'
import { ChevronLeft, ChevronRight, Plus, AlertTriangle } from 'lucide-react'
import { 
  format, parseISO, isSameDay, recordOverlapsDate, 
  recordsOverlapTime, formatTime 
} from '../../core/utils/date'
import { recordIsActiveOnDate } from '../../core/utils/recordFilters'
import { useRecordStore } from '../../core/store/recordStore'
import { useUIStore } from '../../core/store/uiStore'
import { Record } from '../../core/types/record'

export function DayView() {
  const { selectedDate, setSelectedDate, openRecordForm } = useUIStore()
  const { records } = useRecordStore()
  
  const today = new Date()
  const hours = Array.from({ length: 24 }, (_, i) => i)
  
  const dayRecords = records.filter(record => recordOverlapsDate(record, selectedDate) && recordIsActiveOnDate(record, selectedDate))
  
  // Detect conflicts
  const conflicts: Array<[Record, Record]> = []
  for (let i = 0; i < dayRecords.length; i++) {
    for (let j = i + 1; j < dayRecords.length; j++) {
      if (recordsOverlapTime(dayRecords[i], dayRecords[j])) {
        conflicts.push([dayRecords[i], dayRecords[j]])
      }
    }
  }
  
  const handlePrevDay = () => {
    const prev = new Date(selectedDate)
    prev.setDate(prev.getDate() - 1)
    setSelectedDate(prev)
  }
  
  const handleNextDay = () => {
    const next = new Date(selectedDate)
    next.setDate(next.getDate() + 1)
    setSelectedDate(next)
  }
  
  const handleToday = () => {
    setSelectedDate(new Date())
  }
  
  const isToday = isSameDay(selectedDate, today)
  
  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold text-white">
            {selectedDate.toLocaleDateString('th-TH', { 
              weekday: 'long', 
              day: 'numeric', 
              month: 'long', 
              year: 'numeric' 
            })}
          </h2>
          {!isToday && (
            <button
              onClick={handleToday}
              className="px-3 py-1 text-sm bg-primary-600/20 text-primary-400 rounded-lg 
                         hover:bg-primary-600/30 transition-colors"
            >
              วันนี้
            </button>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevDay}
            className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={handleNextDay}
            className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white"
          >
            <ChevronRight size={20} />
          </button>
          <button
            onClick={() => openRecordForm('event')}
            className="btn-primary ml-4"
          >
            <Plus size={18} />
            <span>สร้างรายการ</span>
          </button>
        </div>
      </div>
      
      {/* Conflict Warning */}
      {conflicts.length > 0 && (
        <div className="mb-4 p-3 bg-warning/20 border border-warning/50 rounded-lg flex items-center gap-3">
          <AlertTriangle className="text-warning" size={20} />
          <div>
            <p className="text-warning font-medium">
              มีเหตุการณ์ซ้อนทับกัน {conflicts.length} รายการ
            </p>
            <p className="text-sm text-surface-300">
              {conflicts.map(([r1, r2]) => `${r1.title} กับ ${r2.title}`).join(', ')}
            </p>
          </div>
        </div>
      )}
      
      {/* Time grid */}
      <div className="flex-1 overflow-auto">
        <div className="relative">
          {hours.map((hour) => (
            <div 
              key={hour} 
              className="h-16 flex border-b border-surface-700"
            >
              {/* Time label */}
              <div className="w-20 p-2 text-sm text-surface-400 shrink-0">
                {String(hour).padStart(2, '0')}:00
              </div>
              
              {/* Event slots */}
              <div 
                className="flex-1 hover:bg-surface-750 cursor-pointer relative"
                onClick={() => openRecordForm('event')}
              />
            </div>
          ))}
          
          {/* Events overlay */}
          {dayRecords.map((record) => {
            if (!record.startDate || !record.endDate) return null
            
            const start = parseISO(record.startDate)
            const end = parseISO(record.endDate)
            const startHour = start.getHours() + start.getMinutes() / 60
            const endHour = end.getHours() + end.getMinutes() / 60
            const duration = Math.max(0.5, endHour - startHour)
            
            const hasConflict = conflicts.some(
              ([r1, r2]) => r1.id === record.id || r2.id === record.id
            )
            
            return (
              <div
                key={record.id}
                className={`absolute left-20 right-4 rounded-lg px-3 py-2 text-white overflow-hidden
                           cursor-pointer hover:brightness-110 transition-all
                           ${hasConflict ? 'ring-2 ring-warning' : ''}`}
                style={{
                  backgroundColor: record.color || '#6c5ce7',
                  top: `${startHour * 64}px`,
                  height: `${duration * 64 - 4}px`
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  openRecordForm(record.category, record.id)
                }}
              >
                <div className="font-medium truncate">{record.title}</div>
                <div className="text-sm opacity-80">
                  {formatTime(start)} - {formatTime(end)}
                </div>
                {hasConflict && (
                  <div className="absolute top-2 right-2">
                    <AlertTriangle size={16} className="text-warning" />
                  </div>
                )}
              </div>
            )
          })}
          
          {/* Current time indicator */}
          {isToday && (
            <div 
              className="absolute left-0 right-0 flex items-center pointer-events-none"
              style={{ top: `${(today.getHours() + today.getMinutes() / 60) * 64}px` }}
            >
              <div className="w-20 text-right pr-2">
                <div className="text-xs text-danger font-medium">
                  {formatTime(today)}
                </div>
              </div>
              <div className="flex-1 h-0.5 bg-danger" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
