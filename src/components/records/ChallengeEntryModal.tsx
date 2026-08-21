import React, { useEffect, useState } from 'react'
import { Check, Target } from 'lucide-react'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { Input } from '../common/Input'
import { useUIStore } from '../../core/store/uiStore'
import { useRecordStore } from '../../core/store/recordStore'
import { useChallengeStore } from '../../core/store/challengeStore'
import { useAuthStore } from '../../core/store/authStore'
import { useUserStore } from '../../core/store/userStore'
import { formatCurrency } from '../../core/utils/finance'

export function ChallengeEntryModal() {
  const { challengeEntryEventId, challengeEntryDate, closeChallengeEntry } = useUIStore()
  const { records } = useRecordStore()
  const { entries, upsertEntry } = useChallengeStore()
  const { user } = useAuthStore()
  const { users } = useUserStore()
  const [value, setValue] = useState('')
  const [completed, setCompleted] = useState(false)
  const [note, setNote] = useState('')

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
    closeChallengeEntry()
  }

  return (
    <Modal isOpen={Boolean(challengeEntryEventId)} onClose={closeChallengeEntry} title="ทำภารกิจพิชิตเป้าหมาย">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="p-4 bg-surface-700/50 rounded-xl">
          <div className="flex items-center gap-2 text-white font-semibold"><Target size={18} className="text-primary-400" />{record.title}</div>
          <div className="text-sm text-surface-400 mt-1">วันที่ {new Date(`${challengeEntryDate}T00:00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          {record.targetValue !== undefined && <div className="text-xs text-surface-500 mt-2">เป้าหมาย {type === 'currency' ? formatCurrency(record.targetValue) : `${record.targetValue} ${unit}`}</div>}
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
