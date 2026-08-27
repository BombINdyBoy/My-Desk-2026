import React from 'react'
import { MonthView } from '../components/calendar/MonthView'
import { WeekView } from '../components/calendar/WeekView'
import { DayView } from '../components/calendar/DayView'
import { useUIStore } from '../core/store/uiStore'

export function CalendarPage() {
  const { calendarView } = useUIStore()
  
  return (
    <div className="h-full min-h-0 flex flex-col">
      {/* Calendar View */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {calendarView === 'month' && <MonthView />}
        {calendarView === 'week' && <WeekView />}
        {calendarView === 'day' && <DayView />}
      </div>
    </div>
  )
}
