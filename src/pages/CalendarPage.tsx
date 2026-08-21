import React from 'react'
import { Calendar, List, LayoutGrid, Printer } from 'lucide-react'
import { MonthView } from '../components/calendar/MonthView'
import { WeekView } from '../components/calendar/WeekView'
import { DayView } from '../components/calendar/DayView'
import { useUIStore } from '../core/store/uiStore'
import { useRecordStore } from '../core/store/recordStore'
import { generateCalendarPrintHtml, openPrintWindow } from '../core/utils/export'

export function CalendarPage() {
  const { calendarView, setCalendarView, selectedDate, weekStartDay } = useUIStore()
  const { records } = useRecordStore()

  const handlePrint = () => {
    const html = generateCalendarPrintHtml(records, selectedDate, weekStartDay)
    openPrintWindow(html)
  }
  
  return (
    <div className="h-full min-h-0 flex flex-col">
      {/* View Toggle */}
      <div className="flex items-center gap-2 mb-2 shrink-0">
        <div className="flex bg-surface-800 rounded-lg p-0.5">
          <button
            onClick={() => setCalendarView('month')}
            className={`flex items-center gap-1 px-2 py-1.5 rounded-md transition-all ${
              calendarView === 'month' 
                ? 'bg-primary-600 text-white' 
                : 'text-surface-400 hover:text-white'
            }`}
          >
            <LayoutGrid size={16} />
            <span className="sr-only">เดือน</span>
          </button>
          <button
            onClick={() => setCalendarView('week')}
            className={`flex items-center gap-1 px-2 py-1.5 rounded-md transition-all ${
              calendarView === 'week' 
                ? 'bg-primary-600 text-white' 
                : 'text-surface-400 hover:text-white'
            }`}
          >
            <List size={16} />
            <span className="sr-only">สัปดาห์</span>
          </button>
          <button
            onClick={() => setCalendarView('day')}
            className={`flex items-center gap-1 px-2 py-1.5 rounded-md transition-all ${
              calendarView === 'day' 
                ? 'bg-primary-600 text-white' 
                : 'text-surface-400 hover:text-white'
            }`}
          >
            <Calendar size={16} />
            <span className="sr-only">วัน</span>
          </button>
        </div>
        <div className="flex-1" />
        <button
          onClick={handlePrint}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-800 hover:bg-surface-700 text-surface-400 hover:text-white rounded-lg transition-colors text-sm"
          title="พิมพ์ปฏิทินเดือนนี้"
        >
          <Printer size={14} />
          <span className="hidden sm:inline">พิมพ์</span>
        </button>
      </div>
      
      {/* Calendar View */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {calendarView === 'month' && <MonthView />}
        {calendarView === 'week' && <WeekView />}
        {calendarView === 'day' && <DayView />}
      </div>
    </div>
  )
}
