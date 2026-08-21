import React, { useState, useEffect } from 'react'
import { useUIStore } from '../../core/store/uiStore'
import { th } from 'date-fns/locale'
import { format } from 'date-fns'

export function DateTimeDisplay({ compact = false }: { compact?: boolean }) {
  const { showClock, clockFormat, weekStartDay } = useUIStore()
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (!showClock) return null

  const timeFormat = clockFormat === '12h' ? 'hh:mm:ss a' : 'HH:mm:ss'
  const timeStr = format(now, timeFormat, { locale: th })
  const dateStr = format(now, 'd MMMM yyyy', { locale: th })
  const dayStr = format(now, 'EEEE', { locale: th })

  return (
    <div className={compact ? 'text-left mt-0.5' : 'flex items-center justify-center gap-4 px-6 py-2'}>
      <div className="text-center">
        <div className={`${compact ? 'text-[10px]' : 'text-2xl'} font-bold text-white tracking-wider font-mono`}>
          {timeStr}
        </div>
        <div className={`${compact ? 'text-[9px]' : 'text-xs'} text-surface-400 mt-0.5 whitespace-nowrap`}>
          {dayStr} ที่ {dateStr}
        </div>
      </div>
    </div>
  )
}
