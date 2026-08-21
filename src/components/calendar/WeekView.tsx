import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { 
  startOfWeek, endOfWeek, eachDayOfInterval, format, 
  isSameDay, isSameDayCheck, recordOverlapsDate, parseISO 
} from '../../core/utils/date'
import { recordIsActiveOnDate } from '../../core/utils/recordFilters'
import { useRecordStore } from '../../core/store/recordStore'
import { useUIStore } from '../../core/store/uiStore'
import { Record } from '../../core/types/record'

export function WeekView() {
  const { selectedDate, setSelectedDate, openRecordForm, weekStartDay } = useUIStore()
  const { records } = useRecordStore()
  
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: weekStartDay })
  const weekEnd = endOfWeek(selectedDate, { weekStartsOn: weekStartDay })
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd })
  const today = new Date()
  
  const hours = Array.from({ length: 24 }, (_, i) => i)
  
  const getRecordsForDay = (date: Date): Record[] => {
    return records.filter(record => recordOverlapsDate(record, date) && recordIsActiveOnDate(record, date))
  }
  
  const handlePrevWeek = () => {
    const prev = new Date(selectedDate)
    prev.setDate(prev.getDate() - 7)
    setSelectedDate(prev)
  }
  
  const handleNextWeek = () => {
    const next = new Date(selectedDate)
    next.setDate(next.getDate() + 7)
    setSelectedDate(next)
  }
  
  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold text-white">
            {format(weekStart, 'd MMM')} - {format(weekEnd, 'd MMM yyyy')}
          </h2>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevWeek}
            className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={handleNextWeek}
            className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      
      {/* Day headers */}
      <div className="grid grid-cols-8 gap-px mb-px">
        <div className="bg-surface-800 p-2" />
        {weekDays.map((day) => {
          const isToday = isSameDay(day, today)
          return (
            <div 
              key={day.toISOString()} 
              className={`bg-surface-800 p-2 text-center ${isToday ? 'bg-primary-600/20' : ''}`}
            >
              <div className="text-xs text-surface-400">
                {format(day, 'EEE', { locale: undefined })}
              </div>
              <div className={`text-lg font-semibold ${isToday ? 'text-primary-400' : 'text-white'}`}>
                {format(day, 'd')}
              </div>
            </div>
          )
        })}
      </div>
      
      {/* Time grid */}
      <div className="flex-1 overflow-auto">
        <div className="grid grid-cols-8 gap-px">
          {/* Time labels column */}
          <div className="bg-surface-800">
            {hours.map((hour) => (
              <div key={hour} className="h-16 border-b border-surface-700 p-2 text-xs text-surface-400">
                {String(hour).padStart(2, '0')}:00
              </div>
            ))}
          </div>
          
          {/* Day columns */}
          {weekDays.map((day) => {
            const dayRecords = getRecordsForDay(day)
            const isToday = isSameDay(day, today)
            
            return (
              <div 
                key={day.toISOString()} 
                className={`bg-surface-800 ${isToday ? 'bg-primary-600/5' : ''}`}
              >
                {hours.map((hour) => (
                  <div 
                    key={hour} 
                    className="h-16 border-b border-surface-700 hover:bg-surface-750 cursor-pointer"
                    onClick={() => openRecordForm('event')}
                  />
                ))}
                
                {/* Events overlay */}
                {dayRecords.map((record) => {
                  const start = record.startDate ? parseISO(record.startDate) : null
                  const end = record.endDate ? parseISO(record.endDate) : null
                  
                  if (!start || !end) return null
                  
                  const startHour = start.getHours()
                  const endHour = end.getHours()
                  const duration = Math.max(1, endHour - startHour)
                  
                  return (
                    <div
                      key={record.id}
                      className="absolute left-0 right-0 mx-1 rounded px-2 py-1 text-xs text-white overflow-hidden
                                 cursor-pointer hover:brightness-110 transition-all"
                      style={{
                        backgroundColor: record.color || '#6c5ce7',
                        top: `${startHour * 64 + 8}px`,
                        height: `${duration * 64 - 4}px`
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        openRecordForm(record.category, record.id)
                      }}
                    >
                      {record.title}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
