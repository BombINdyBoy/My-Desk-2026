// GoalProgressPanel.tsx — Quick Reply สำหรับอัพเดท Progress ของ Goal/Event
// แสดงเมื่อคลิกวันที่มี event/goal
// v2: เพิ่มคะแนนความสำเร็จ + ถามเมื่อถึงเป้าหมาย

import React, { useState, useMemo } from 'react'
import { 
  Target, TrendingUp, CheckCircle, Clock, Calendar, 
  ChevronRight, X, Plus, Minus, Edit3, Trophy, Star,
  ArrowRight, RefreshCw, StopCircle
} from 'lucide-react'
import { useRecordStore } from '../../core/store/recordStore'
import { useUIStore } from '../../core/store/uiStore'
import { useAuthStore } from '../../core/store/authStore'
import { Record } from '../../core/types/record'
import { formatDateShort } from '../../core/utils/date'

interface GoalProgressPanelProps {
  date: Date
  record: Record
  onClose: () => void
}

type CompletionAction = 'continue' | 'stop' | null

export function GoalProgressPanel({ date, record, onClose }: GoalProgressPanelProps) {
  const { updateRecord } = useRecordStore()
  const { openRecordForm } = useUIStore()
  const { user } = useAuthStore()
  
  const [customAmount, setCustomAmount] = useState('')
  const [dailyCount, setDailyCount] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [showCompletionDialog, setShowCompletionDialog] = useState(false)
  const [completionAction, setCompletionAction] = useState<CompletionAction>(null)

  // Determine goal/plan type
  const goalType = useMemo(() => {
    // Task with deadline (plan type)
    if (record.category === 'task' && record.endDate) {
      return 'plan'
    }
    // Day-based goal with daily count (e.g., "วิ่ง 5 รอบ/วัน 31 วัน")
    if (record.challengeType === 'day' && record.challengeUnit && record.challengeUnit !== 'วัน' && record.targetValueMin) {
      return 'daily_count'
    }
    // Day-based goal (binary check-in: done/not done per day)
    if (record.challengeType === 'day' || record.challengeUnit === 'วัน') {
      return 'daily'
    }
    // Boolean goal (done/not done)
    if (record.challengeType === 'boolean') {
      return 'boolean'
    }
    // Financial goal (money-based)
    if (record.amount !== undefined || record.financeType) {
      return 'financial'
    }
    // Activity goal (count-based, like times)
    if (record.challengeUnit) {
      return 'activity'
    }
    // Default: check if target suggests count
    return 'financial'
  }, [record])

  // Check if already checked in today
  const isCheckedInToday = useMemo(() => {
    const today = new Date().toISOString().split('T')[0]
    const activeDates = record.activeDates || []
    return activeDates.includes(today)
  }, [record])

  // Calculate progress
  const progress = useMemo(() => {
    const current = record.progress || 0
    const target = record.targetValue || record.amount || 0
    const percentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0
    const remaining = Math.max(0, target - current)
    const isCompleted = current >= target && target > 0
    
    // Calculate days remaining
    const endDate = record.endDate ? new Date(record.endDate) : null
    const today = new Date()
    const daysRemaining = endDate ? Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : null
    
    // Calculate total days in range (for activity goals)
    const startDate = record.startDate ? new Date(record.startDate) : null
    const totalDays = (startDate && endDate) ? Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1 : null
    
    // Calculate days passed
    const daysPassed = startDate ? Math.ceil((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1 : null
    
    return { 
      current, 
      target, 
      percentage, 
      remaining, 
      isCompleted,
      daysRemaining,
      totalDays,
      daysPassed
    }
  }, [record])

  // Calculate success score (สำหรับ activity goals และ plans)
  const successScore = useMemo(() => {
    // For activity goals
    if (goalType === 'activity' && progress.totalDays && progress.daysPassed) {
      const expectedProgress = Math.round((progress.daysPassed / progress.totalDays) * progress.target)
      const actualProgress = progress.current
      const score = expectedProgress > 0 ? Math.round((actualProgress / expectedProgress) * 100) : 100
      
      let rating: string
      let ratingColor: string
      if (score >= 120) {
        rating = '🏆 ยอดเยี่ยม'
        ratingColor = 'text-yellow-400'
      } else if (score >= 100) {
        rating = '✅ ตามแผน'
        ratingColor = 'text-green-400'
      } else if (score >= 80) {
        rating = '⚠️ ควรเร่ง'
        ratingColor = 'text-orange-400'
      } else {
        rating = '🔴 ล่าช้า'
        ratingColor = 'text-red-400'
      }
      
      return {
        score,
        expected: expectedProgress,
        actual: actualProgress,
        rating,
        ratingColor,
        daysPassed: progress.daysPassed,
        totalDays: progress.totalDays,
        type: 'activity' as const,
      }
    }
    
    // For plans/tasks with deadlines
    if (goalType === 'plan' && progress.daysPassed && progress.totalDays) {
      const timeProgress = Math.round((progress.daysPassed / progress.totalDays) * 100)
      const workProgress = progress.percentage
      
      // Compare time passed vs work completed
      const score = timeProgress > 0 ? Math.round((workProgress / timeProgress) * 100) : 100
      
      let rating: string
      let ratingColor: string
      if (progress.isCompleted) {
        rating = '🏆 เสร็จก่อนกำหนด!'
        ratingColor = 'text-yellow-400'
      } else if (score >= 100) {
        rating = '✅ ตามแผน'
        ratingColor = 'text-green-400'
      } else if (score >= 70) {
        rating = '⚠️ ควรเร่ง'
        ratingColor = 'text-orange-400'
      } else {
        rating = '🔴 ล่าช้า'
        ratingColor = 'text-red-400'
      }
      
      return {
        score,
        expected: timeProgress,
        actual: workProgress,
        rating,
        ratingColor,
        daysPassed: progress.daysPassed,
        totalDays: progress.totalDays,
        type: 'plan' as const,
      }
    }
    
    return null
  }, [goalType, progress])

  // Quick amount buttons
  const quickAmounts = useMemo(() => {
    const target = progress.target
    
    // For plans/tasks - show percentage increments
    if (goalType === 'plan') {
      const remaining = 100 - progress.current
      return [10, 25, 50, remaining]
        .filter((v, i, a) => a.indexOf(v) === i && v > 0 && v <= remaining)
        .slice(0, 4)
    }
    
    if (target <= 0) {
      return goalType === 'activity' ? [1, 2, 3, 5] : [100, 500, 1000, 2000]
    }
    
    if (goalType === 'activity') {
      // For activity goals, suggest count increments
      const step = Math.max(1, Math.ceil(target / 10))
      return [1, step, step * 2, Math.min(progress.remaining, step * 5)]
        .filter((v, i, a) => a.indexOf(v) === i && v > 0)
        .slice(0, 4)
    }
    
    // For financial goals
    const step = Math.ceil(target / 10)
    return [
      Math.round(step),
      Math.round(step * 2),
      Math.round(step * 5),
      Math.round(progress.remaining),
    ].filter((v, i, a) => a.indexOf(v) === i && v > 0).slice(0, 4)
  }, [progress, goalType])

  // Handle quick update
  const handleQuickUpdate = async (amount: number) => {
    setIsUpdating(true)
    try {
      const newTotal = progress.current + amount
      const reachedTarget = newTotal >= progress.target && progress.target > 0
      
      await updateRecord(record.id, {
        progress: newTotal,
        isCompleted: reachedTarget,
      })
      
      if (reachedTarget && !progress.isCompleted) {
        // Just reached target! Show completion dialog
        setShowCompletionDialog(true)
      } else {
        setShowSuccess(true)
        setTimeout(() => {
          onClose()
        }, 1000)
      }
    } catch (error) {
      console.error('Error updating progress:', error)
    } finally {
      setIsUpdating(false)
    }
  }

  // Handle daily check-in (toggle done/not done)
  const handleDailyCheckIn = async () => {
    setIsUpdating(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      const activeDates = record.activeDates || []
      
      let newActiveDates: string[]
      let newProgress: number
      
      if (isCheckedInToday) {
        // Uncheck - remove today from activeDates
        newActiveDates = activeDates.filter(d => d !== today)
        newProgress = Math.max(0, (record.progress || 0) - 1)
      } else {
        // Check in - add today to activeDates
        newActiveDates = [...activeDates, today]
        newProgress = (record.progress || 0) + 1
      }
      
      const reachedTarget = newProgress >= progress.target && progress.target > 0
      
      await updateRecord(record.id, {
        progress: newProgress,
        activeDates: newActiveDates,
        isCompleted: reachedTarget,
      })
      
      if (reachedTarget && !progress.isCompleted) {
        setShowCompletionDialog(true)
      } else {
        setShowSuccess(true)
        setTimeout(() => {
          onClose()
        }, 1000)
      }
    } catch (error) {
      console.error('Error updating daily check-in:', error)
    } finally {
      setIsUpdating(false)
    }
  }

  // Handle daily count update (e.g., วิ่ง 5 รอบวันนี้)
  const handleDailyCountUpdate = async () => {
    const count = parseInt(dailyCount)
    if (isNaN(count) || count < 0) return
    
    setIsUpdating(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      const activeDates = record.activeDates || []
      const dailyCounts = (record as any).dailyCounts || {} // Store daily counts separately
      
      // Update daily count for today
      const newDailyCounts = { ...dailyCounts, [today]: count }
      
      // Calculate total progress from all daily counts
      const newProgress = Object.values(newDailyCounts).reduce((sum: number, val: any) => sum + (Number(val) || 0), 0)
      
      // Update activeDates (add today if count > 0)
      let newActiveDates = [...activeDates]
      if (count > 0 && !newActiveDates.includes(today)) {
        newActiveDates.push(today)
      } else if (count === 0 && newActiveDates.includes(today)) {
        newActiveDates = newActiveDates.filter(d => d !== today)
      }
      
      const reachedTarget = newProgress >= progress.target && progress.target > 0
      
      await updateRecord(record.id, {
        progress: newProgress,
        activeDates: newActiveDates,
        dailyCounts: newDailyCounts,
        isCompleted: reachedTarget,
      })
      
      if (reachedTarget && !progress.isCompleted) {
        setShowCompletionDialog(true)
      } else {
        setShowSuccess(true)
        setTimeout(() => {
          onClose()
        }, 1000)
      }
    } catch (error) {
      console.error('Error updating daily count:', error)
    } finally {
      setIsUpdating(false)
    }
  }

  // Handle custom amount update
  const handleCustomUpdate = async () => {
    const amount = parseFloat(customAmount)
    if (isNaN(amount) || amount <= 0) return
    await handleQuickUpdate(amount)
    setCustomAmount('')
  }

  // Handle completion dialog action
  const handleCompletionAction = async (action: CompletionAction) => {
    setCompletionAction(action)
    
    if (action === 'stop') {
      // Mark as completed
      await updateRecord(record.id, {
        isCompleted: true,
        completedAt: new Date().toISOString(),
      })
      setShowCompletionDialog(false)
      setShowSuccess(true)
      setTimeout(() => {
        onClose()
      }, 1500)
    } else {
      // Continue until end date
      setShowCompletionDialog(false)
      setShowSuccess(true)
      setTimeout(() => {
        onClose()
      }, 1000)
    }
  }

  // Handle edit goal
  const handleEdit = () => {
    openRecordForm(record.category, record.id)
    onClose()
  }

  // Format currency, count, or percentage
  const formatValue = (value: number) => {
    if (goalType === 'plan') {
      return `+${value}%`
    }
    if (goalType === 'activity') {
      return `${value} ${record.challengeUnit || 'ครั้ง'}`
    }
    return `฿${value.toLocaleString()}`
  }

  // Format for stats display
  const formatStatValue = (value: number, type: 'current' | 'target') => {
    if (goalType === 'plan') {
      return type === 'current' ? `${progress.current}%` : '100%'
    }
    return formatValue(value)
  }

  return (
    <div className="bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl overflow-hidden w-80">
      {/* Header */}
      <div className="px-4 py-3 border-b border-surface-700" style={{ borderLeftColor: record.color || '#06b6d4', borderLeftWidth: 4 }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">{record.icon || '🎯'}</span>
            <div>
              <h3 className="text-sm font-semibold text-white">{record.title}</h3>
              <p className="text-[10px] text-surface-400">{formatDateShort(date)}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Progress Section */}
      <div className="px-4 py-4 border-b border-surface-700 bg-surface-800/50">
        {/* Progress Bar */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-surface-400">ความคืบหน้า</span>
            <span className={`text-xs font-bold ${progress.isCompleted ? 'text-green-400' : 'text-white'}`}>
              {progress.percentage}%
              {progress.isCompleted && ' ✓'}
            </span>
          </div>
          <div className="w-full bg-surface-700 rounded-full h-3">
            <div 
              className="h-3 rounded-full transition-all duration-500"
              style={{ 
                width: `${Math.min(100, progress.percentage)}%`,
                backgroundColor: progress.isCompleted ? '#10b981' : (record.color || '#06b6d4')
              }}
            />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="text-center p-2 bg-surface-700/50 rounded-xl">
            <div className="text-[10px] text-surface-400">
              {goalType === 'plan' ? 'ทำแล้ว' : 'สะสมแล้ว'}
            </div>
            <div className="text-lg font-bold" style={{ color: record.color || '#06b6d4' }}>
              {formatStatValue(progress.current, 'current')}
            </div>
          </div>
          <div className="text-center p-2 bg-surface-700/50 rounded-xl">
            <div className="text-[10px] text-surface-400">เป้าหมาย</div>
            <div className="text-lg font-bold text-white">
              {formatStatValue(progress.target, 'target')}
            </div>
          </div>
        </div>

        {/* Remaining & Days */}
        <div className="flex items-center justify-between mt-3 text-xs">
          <span className="text-surface-400">
            เหลืออีก <span className="text-yellow-400 font-medium">{formatValue(progress.remaining)}</span>
          </span>
          {progress.daysRemaining !== null && (
            <span className="text-surface-400">
              <Clock size={12} className="inline mr-1" />
              อีก {progress.daysRemaining} วัน
            </span>
          )}
        </div>
      </div>

      {/* Success Score (สำหรับ activity goals และ plans) */}
      {successScore && (
        <div className="px-4 py-3 border-b border-surface-700 bg-surface-800/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star size={14} className="text-yellow-400" />
              <span className="text-xs text-surface-400">
                {successScore.type === 'plan' ? '📊 เทียบแพลน vs สถานะ' : '⭐ คะแนนความสำเร็จ'}
              </span>
            </div>
            <span className={`text-sm font-bold ${successScore.ratingColor}`}>
              {successScore.rating}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-3 text-[10px] text-surface-500">
            <span>เวลาผ่าน {successScore.daysPassed}/{successScore.totalDays} วัน</span>
            <span>•</span>
            <span>งานทำแล้ว {successScore.actual}%</span>
            {successScore.type === 'plan' && (
              <>
                <span>•</span>
                <span>คาดหวัง {successScore.expected}%</span>
              </>
            )}
          </div>
          {/* Visual comparison bar for plans */}
          {successScore.type === 'plan' && (
            <div className="mt-2 relative">
              <div className="w-full bg-surface-700 rounded-full h-2">
                {/* Expected progress (gray) */}
                <div 
                  className="absolute h-2 rounded-full bg-surface-500/50"
                  style={{ width: `${Math.min(100, successScore.expected)}%` }}
                />
                {/* Actual progress (colored) */}
                <div 
                  className="absolute h-2 rounded-full"
                  style={{ 
                    width: `${Math.min(100, successScore.actual)}%`,
                    backgroundColor: successScore.actual >= successScore.expected ? '#10b981' : '#f59e0b'
                  }}
                />
              </div>
              <div className="flex justify-between mt-1 text-[9px] text-surface-500">
                <span>⏱️ ตามเวลา</span>
                <span>📋 ตามงาน</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Completion Dialog */}
      {showCompletionDialog && (
        <div className="px-4 py-4 border-b border-surface-700 bg-green-900/20">
          <div className="text-center mb-3">
            <Trophy size={32} className="mx-auto text-yellow-400 mb-2" />
            <p className="text-sm font-bold text-white">🎉 บรรลุเป้าหมายแล้ว!</p>
            <p className="text-xs text-surface-400 mt-1">
              สะสมครบ {formatValue(progress.target)} เรียบร้อย
            </p>
          </div>
          <p className="text-xs text-surface-400 text-center mb-3">
            ต้องการทำต่อจนถึงวันสุดท้ายหรือไม่?
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => handleCompletionAction('continue')}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-primary-500/50 bg-primary-600/20 hover:bg-primary-600/30 transition-all"
            >
              <RefreshCw size={14} className="text-primary-400" />
              <span className="text-xs font-medium text-primary-400">ทำต่อ</span>
            </button>
            <button
              onClick={() => handleCompletionAction('stop')}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-surface-600 bg-surface-700 hover:bg-surface-600 transition-all"
            >
              <StopCircle size={14} className="text-surface-400" />
              <span className="text-xs font-medium text-white">หยุด</span>
            </button>
          </div>
        </div>
      )}

      {/* Quick Reply Buttons */}
      {!showSuccess && !showCompletionDialog && (
        <div className="px-4 py-4">
          {/* === Daily Check-in (Binary: Done/Not Done) === */}
          {(goalType === 'daily' || goalType === 'boolean') && (
            <>
              <div className="text-[10px] text-surface-500 mb-3">📋 เช็คอินวันนี้</div>
              <button
                onClick={handleDailyCheckIn}
                disabled={isUpdating}
                className={`w-full flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all disabled:opacity-50 ${
                  isCheckedInToday
                    ? 'border-green-500 bg-green-500/20 hover:bg-green-500/30'
                    : 'border-surface-600 bg-surface-700 hover:bg-surface-600'
                }`}
              >
                {isUpdating ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span className="text-2xl">{isCheckedInToday ? '✅' : '⬜'}</span>
                    <span className="text-base font-bold text-white">
                      {isCheckedInToday ? 'วันนี้ทำแล้ว ✓' : 'วันนี้ยังไม่ได้ทำ'}
                    </span>
                  </>
                )}
              </button>
              <p className="text-[10px] text-surface-500 text-center mt-2">
                {isCheckedInToday ? 'คลิกอีกครั้งเพื่อยกเลิก' : 'คลิกเพื่อบันทึกว่าทำแล้ว'}
              </p>
            </>
          )}

          {/* === Daily + Count (e.g., วิ่ง 5 รอบ/วัน) === */}
          {goalType === 'daily_count' && (
            <>
              <div className="text-[10px] text-surface-500 mb-3">📋 วันนี้ทำได้กี่{record.challengeUnit || 'ครั้ง'}?</div>
              
              {/* Show today's count if already checked in */}
              {isCheckedInToday && (
                <div className="mb-3 p-3 bg-green-500/10 border border-green-500/30 rounded-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-green-400">✓ เช็คอินแล้ววันนี้</span>
                    <span className="text-sm font-bold text-green-400">
                      {(record as any).dailyCounts?.[new Date().toISOString().split('T')[0]] || 0} {record.challengeUnit}
                    </span>
                  </div>
                </div>
              )}
              
              {/* Quick count buttons */}
              <div className="grid grid-cols-4 gap-2 mb-3">
                {[1, 2, 3, 5].map(count => (
                  <button
                    key={count}
                    onClick={() => {
                      setDailyCount(String(count))
                      setTimeout(() => handleDailyCountUpdate(), 100)
                    }}
                    disabled={isUpdating}
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-surface-600 bg-surface-700 hover:bg-surface-600 transition-all disabled:opacity-50"
                  >
                    <Plus size={14} className="text-green-400 mb-1" />
                    <span className="text-sm font-bold text-white">{count}</span>
                    <span className="text-[9px] text-surface-400">{record.challengeUnit}</span>
                  </button>
                ))}
              </div>
              
              {/* Custom count input */}
              <div className="flex gap-2">
                <input
                  type="number"
                  value={dailyCount}
                  onChange={(e) => setDailyCount(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleDailyCountUpdate()}
                  placeholder="จำนวนเอง..."
                  className="flex-1 px-3 py-2 bg-surface-700 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
                />
                <button
                  onClick={handleDailyCountUpdate}
                  disabled={!dailyCount || isUpdating}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-surface-600 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  {isUpdating ? '...' : 'บันทึก'}
                </button>
              </div>
              
              <p className="text-[10px] text-surface-500 text-center mt-2 mb-3">
                สะสมทั้งหมด {progress.current} / {progress.target} {record.challengeUnit}
              </p>
              
              {/* Daily Breakdown - แสดงย้อนหลัง 7 วัน */}
              {(() => {
                const dailyCounts = (record as any).dailyCounts || {}
                const today = new Date()
                const recentDays = Array.from({ length: 7 }, (_, i) => {
                  const d = new Date(today)
                  d.setDate(d.getDate() - (6 - i))
                  const dateKey = d.toISOString().split('T')[0]
                  return {
                    date: dateKey,
                    day: d.toLocaleDateString('th-TH', { weekday: 'short' }),
                    count: dailyCounts[dateKey] || 0,
                  }
                })
                
                const hasAnyData = recentDays.some(d => d.count > 0)
                if (!hasAnyData) return null
                
                return (
                  <div className="mt-2 p-2 bg-surface-700/30 rounded-xl">
                    <div className="text-[9px] text-surface-500 mb-2 text-center">📊 7 วันล่าสุด</div>
                    <div className="flex justify-between gap-1">
                      {recentDays.map(d => (
                        <div key={d.date} className="flex flex-col items-center">
                          <div className={`text-[9px] mb-1 ${d.date === today.toISOString().split('T')[0] ? 'text-primary-400 font-bold' : 'text-surface-500'}`}>
                            {d.day}
                          </div>
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                            d.count > 0 ? 'bg-green-500/20 text-green-400' : 'bg-surface-700 text-surface-500'
                          }`}>
                            {d.count > 0 ? d.count : '-'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })()}
            </>
          )}

          {/* === Numeric Input (Financial/Activity) === */}
          {(goalType === 'financial' || goalType === 'activity' || goalType === 'plan') && (
            <>
              <div className="text-[10px] text-surface-500 mb-2">⚡ เพิ่มความคืบหน้า</div>
              
              {/* Quick Amount Buttons */}
              <div className="grid grid-cols-2 gap-2 mb-3">
                {quickAmounts.map(amount => (
                  <button
                    key={amount}
                    onClick={() => handleQuickUpdate(amount)}
                    disabled={isUpdating}
                    className="flex items-center justify-center gap-1 p-3 rounded-xl border border-surface-600 bg-surface-700 hover:bg-surface-600 transition-all disabled:opacity-50"
                  >
                    <Plus size={14} className="text-green-400" />
                    <span className="text-sm font-bold text-white">
                      {goalType === 'plan' ? `+${amount}%` : formatValue(amount)}
                    </span>
                  </button>
                ))}
              </div>

              {/* Custom Amount Input */}
              <div className="flex gap-2">
                <input
                  type="number"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCustomUpdate()}
                  placeholder={goalType === 'plan' ? 'เปอร์เซ็นต์...' : goalType === 'activity' ? 'จำนวนครั้ง...' : 'จำนวนเงิน...'}
                  className="flex-1 px-3 py-2 bg-surface-700 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
                />
                <button
                  onClick={handleCustomUpdate}
                  disabled={!customAmount || isUpdating}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-surface-600 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  {isUpdating ? '...' : 'เพิ่ม'}
                </button>
              </div>
            </>
          )}

          {/* Edit Button */}
          <button
            onClick={handleEdit}
            className="w-full mt-3 flex items-center justify-center gap-2 p-2 text-xs text-surface-400 hover:text-white transition-colors"
          >
            <Edit3 size={12} />
            แก้ไขรายละเอียด
          </button>
        </div>
      )}

      {/* Success State */}
      {showSuccess && (
        <div className="px-4 py-6 text-center">
          <CheckCircle size={48} className="mx-auto text-green-400 mb-2" />
          <p className="text-sm font-medium text-white">
            {completionAction === 'stop' ? '✅ หยุดแล้ว!' : 'อัพเดทสำเร็จ!'}
          </p>
          <p className="text-xs text-surface-400 mt-1">
            สะสมแล้ว {formatValue(progress.current)} / {formatValue(progress.target)}
          </p>
        </div>
      )}
    </div>
  )
}

export default GoalProgressPanel
