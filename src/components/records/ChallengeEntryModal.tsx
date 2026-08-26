import React, { useEffect, useState, useMemo } from 'react'
import { Check, Target, Trophy, ArrowRight } from 'lucide-react'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { Input } from '../common/Input'
import { useUIStore } from '../../core/store/uiStore'
import { useRecordStore } from '../../core/store/recordStore'
import { useChallengeStore } from '../../core/store/challengeStore'
import { useAuthStore } from '../../core/store/authStore'
import { useUserStore } from '../../core/store/userStore'
import { formatCurrency } from '../../core/utils/finance'
import { dateKey } from '../../core/utils/date'

export function ChallengeEntryModal() {
  const { challengeEntryEventId, challengeEntryDate, closeChallengeEntry } = useUIStore()
  const { records } = useRecordStore()
  const { entries, upsertEntry } = useChallengeStore()
  const { user } = useAuthStore()
  const { users } = useUserStore()
  const [value, setValue] = useState('')
  const [completed, setCompleted] = useState(false)
  const [note, setNote] = useState('')
  const [showGoalAchieved, setShowGoalAchieved] = useState(false)
  const [goalAchievedInfo, setGoalAchievedInfo] = useState<{ total: number; target: number } | null>(null)

  const record = challengeEntryEventId ? records.find(item => item.id === challengeEntryEventId) : undefined
  const profileId = user?.profileId || 'user1'
  const existing = record && challengeEntryDate
    ? entries.find(entry => entry.eventId === record.id && entry.userId === profileId && entry.entryDate === challengeEntryDate)
    : undefined
  const profile = users.find(item => item.id === profileId)

  useEffect(() => {
    setValue(existing?.numericValue?.toString() || '')
    setCompleted(Boolean(existing?.booleanValue))
    setNote(existing?.note || '')
  }, [existing?.id, challengeEntryDate, challengeEntryEventId])

  // Calculate total progress for this event
  const totalProgress = useMemo(() => {
    if (!record) return 0
    const eventEntries = entries.filter(e => e.eventId === record.id)
    if (record.challengeType === 'boolean') {
      return eventEntries.filter(e => e.booleanValue).length
    }
    return eventEntries.reduce((sum, e) => sum + (e.numericValue || 0), 0)
  }, [entries, record])

  // Check if goal is achieved
  const isGoalAchieved = useMemo(() => {
    if (!record || !record.targetValue) return false
    return totalProgress >= record.targetValue
  }, [totalProgress, record])

  // Check if this is the last day of the event
  const isLastDay = useMemo(() => {
    if (!record || !record.endDate || !challengeEntryDate) return false
    const endDate = dateKey(new Date(record.endDate))
    return challengeEntryDate >= endDate
  }, [record, challengeEntryDate])

  // Check if goal was just achieved (this entry triggered it)
  const wasJustAchieved = useMemo(() => {
    if (!record || !record.targetValue) return false
    const prevEntries = entries.filter(e => e.eventId === record.id && e.entryDate !== challengeEntryDate)
    const prevTotal = record.challengeType === 'boolean'
      ? prevEntries.filter(e => e.booleanValue).length
      : prevEntries.reduce((sum, e) => sum + (e.numericValue || 0), 0)
    return prevTotal < record.targetValue && totalProgress >= record.targetValue
  }, [entries, record, challengeEntryDate, totalProgress])

  if (!record || !challengeEntryDate) return null
  const type = record.challengeType || 'currency'
  const unit = record.challengeUnit || (type === 'currency' ? 'บาท' : 'ครั้ง')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await upsertEntry({
      eventId: record.id,
      userId: profileId,
      entryDate: challengeEntryDate,
      numericValue: type === 'boolean' ? undefined : Math.max(0, Number(value) || 0),
      booleanValue: type === 'boolean' ? completed : undefined,
      note: note || undefined,
    })

    // Calculate new total after this entry
    const newNumericValue = type === 'boolean' ? 0 : Math.max(0, Number(value) || 0)
    const newBooleanValue = type === 'boolean' ? completed : false
    const newTotal = totalProgress + (type === 'boolean' ? (newBooleanValue ? 1 : 0) : newNumericValue)

    // Check if goal just achieved
    if (record.targetValue && newTotal >= record.targetValue && totalProgress < record.targetValue) {
      setGoalAchievedInfo({ total: newTotal, target: record.targetValue })
      setShowGoalAchieved(true)
      return
    }

    closeChallengeEntry()
  }

  const handleGoalAchievedContinue = () => {
    setShowGoalAchieved(false)
    closeChallengeEntry()
  }

  const handleGoalAchievedStop = async () => {
    // Mark event as completed
    const { updateRecord } = useRecordStore.getState()
    await updateRecord(record.id, {
      isCompleted: true,
      completedAt: new Date().toISOString(),
      progress: 100
    })
    setShowGoalAchieved(false)
    closeChallengeEntry()
  }

  // Goal achieved dialog
  if (showGoalAchieved && goalAchievedInfo) {
    return (
      <Modal isOpen={true} onClose={() => setShowGoalAchieved(false)} title="🎉 บรรลุเป้าหมายแล้ว!">
        <div className="space-y-5">
          <div className="p-6 bg-gradient-to-br from-primary-600/20 to-secondary-600/20 rounded-xl text-center">
            <Trophy size={48} className="mx-auto text-yellow-400 mb-3" />
            <div className="text-lg font-bold text-white mb-1">ยินดีด้วย!</div>
            <div className="text-surface-300">คุณบรรลุเป้าหมาย "{record.title}" แล้ว</div>
            <div className="text-2xl font-bold text-primary-400 mt-3">
              {goalAchievedInfo.total.toLocaleString()} / {goalAchievedInfo.target.toLocaleString()} {unit}
            </div>
          </div>
          {!isLastDay && (
            <div className="p-4 bg-surface-700/50 rounded-xl">
              <div className="text-sm text-surface-300 mb-3">ยังมีวันที่เหลืออยู่ในอีเว้นต์นี้ ต้องการทำต่อหรือไม่?</div>
              <div className="flex gap-3">
                <Button onClick={handleGoalAchievedStop} variant="danger" className="flex-1">
                  หยุด — จัดเก็บในประวัติ
                </Button>
                <Button onClick={handleGoalAchievedContinue} className="flex-1">
                  ทำต่อ <ArrowRight size={16} />
                </Button>
              </div>
            </div>
          )}
          {isLastDay && (
            <div className="flex justify-end">
              <Button onClick={() => { handleGoalAchievedStop() }}>ปิด</Button>
            </div>
          )}
        </div>
      </Modal>
    )
  }

  return (
    <Modal isOpen={Boolean(challengeEntryEventId)} onClose={closeChallengeEntry} title="ทำภารกิจพิชิตเป้าหมาย">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="p-4 bg-surface-700/50 rounded-xl">
          <div className="flex items-center gap-2 text-white font-semibold"><Target size={18} className="text-primary-400" />{record.title}</div>
          <div className="text-sm text-surface-400 mt-1">วันที่ {new Date(`${challengeEntryDate}T00:00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          {record.targetValue !== undefined && (
            <div className="mt-2">
              <div className="text-xs text-surface-500">เป้าหมาย {type === 'currency' ? formatCurrency(record.targetValue) : `${record.targetValue} ${unit}`}</div>
              <div className="text-xs text-primary-400 mt-1">ความคืบหน้า: {totalProgress.toLocaleString()} / {record.targetValue.toLocaleString()} {unit} ({Math.min(100, Math.round((totalProgress / record.targetValue) * 100))}%)</div>
            </div>
          )}
        </div>
        <div className="text-sm text-surface-300">ผู้บันทึก: <span className="text-white">{profile?.avatar} {profile?.name || user?.name || 'ผม'}</span></div>
        {type === 'boolean' ? (
          <button type="button" onClick={() => setCompleted(value => !value)} className={`w-full p-4 rounded-xl border flex items-center justify-center gap-2 ${completed ? 'bg-success/20 border-success text-success' : 'bg-surface-700 border-surface-600 text-surface-400'}`}>
            <Check size={18} /> {completed ? 'ทำสำเร็จแล้ว' : 'ยังไม่ได้ทำ'}
          </button>
        ) : (
          <Input label={`จำนวน (${unit})`} type="number" min="0" step="0.01" value={value} onChange={event => setValue(event.target.value)} required />
        )}
        <textarea value={note} onChange={event => setNote(event.target.value)} placeholder="หมายเหตุ (ถ้ามี)" className="input w-full h-20 resize-none" />
        <div className="flex justify-end gap-2 pt-3 border-t border-surface-700">
          <Button type="button" variant="ghost" onClick={closeChallengeEntry}>ยกเลิก</Button>
          <Button type="submit">บันทึกภารกิจ</Button>
        </div>
      </form>
    </Modal>
  )
}
