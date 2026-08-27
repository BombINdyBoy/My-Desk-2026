import React, { useMemo, useState } from 'react'
import { Calendar, Copy, Mail, Send, X } from 'lucide-react'
import { useRecordStore } from '../../core/store/recordStore'
import { useAuthStore } from '../../core/store/authStore'
import { dateKey, formatDateShort } from '../../core/utils/date'

interface LeaveRequestModalProps {
  dates: Date[]
  onClose: () => void
}

export function LeaveRequestModal({ dates, onClose }: LeaveRequestModalProps) {
  const { addRecord } = useRecordStore()
  const { user } = useAuthStore()
  const [reason, setReason] = useState('ลาพักร้อน')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [created, setCreated] = useState(false)
  const [copied, setCopied] = useState(false)

  const sortedDates = useMemo(() => [...dates].sort((a, b) => a.getTime() - b.getTime()), [dates])
  const dateLabels = sortedDates.map(formatDateShort).join(', ')
  const dateKeys = sortedDates.map(dateKey)
  const startDate = dateKeys[0]
  const endDate = dateKeys[dateKeys.length - 1]
  const subject = `ขอลาหยุด: ${reason}`
  const body = `เรียนผู้เกี่ยวข้อง\n\nข้าพเจ้า ${user?.name || 'ผู้ยื่นคำขอ'} ขออนุญาต${reason} จำนวน ${dates.length} วัน\nวันที่: ${dateLabels}\n\nจึงเรียนมาเพื่อโปรดพิจารณา\nขอบคุณครับ/ค่ะ\n${user?.name || 'ผู้ยื่นคำขอ'}`

  const createLeaveRecord = async () => {
    if (created) return
    await addRecord({
      title: `${reason} (${dates.length} วัน)`,
      description: 'รายการวันหยุดส่วนตัว',
      category: 'event',
      recordType: 'event',
      recordSubType: 'deadline',
      icon: '🏖️',
      color: '#f59e0b',
      startDate: `${startDate}T00:00:00`,
      endDate: `${endDate}T23:59:59`,
      allDay: true,
      activeDates: dateKeys,
      createdBy: user?.profileId || user?.id || 'user1',
    })
    setCreated(true)
  }

  const copyDraft = async () => {
    await navigator.clipboard.writeText(`เรื่อง: ${subject}\n\n${body}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const openEmail = () => {
    const query = new URLSearchParams({ subject, body })
    window.open(`mailto:${recipientEmail}?${query.toString()}`, '_blank')
  }

  const openLine = () => {
    window.open(`https://line.me/R/msg/text/?${encodeURIComponent(`เรื่อง: ${subject}\n\n${body}`)}`, '_blank')
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-lg max-h-[90vh] overflow-auto bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl" onClick={event => event.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-surface-700">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2"><Calendar size={18} className="text-amber-400" /> สร้างวันลาและจดหมาย</h2>
            <p className="text-xs text-surface-400 mt-1">เลือกแล้ว {dates.length} วัน: {dateLabels}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs text-surface-400 mb-1">ประเภทการลา</label>
            <input value={reason} onChange={event => setReason(event.target.value)} className="input w-full" placeholder="เช่น ลาพักร้อน, ลากิจ" />
          </div>
          <div>
            <label className="block text-xs text-surface-400 mb-1">อีเมลผู้รับ (ไม่บังคับ)</label>
            <input type="email" value={recipientEmail} onChange={event => setRecipientEmail(event.target.value)} className="input w-full" placeholder="หัวหน้า@บริษัท.com" />
          </div>
          <div className="p-3 rounded-xl bg-surface-700/50 border border-surface-600 whitespace-pre-wrap text-xs text-surface-300">เรื่อง: {subject}\n\n{body}</div>

          {!created ? (
            <button onClick={createLeaveRecord} className="w-full px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium">สร้างรายการวันลาในปฏิทิน</button>
          ) : (
            <div className="text-center text-xs text-emerald-400">สร้างรายการวันลาในปฏิทินแล้ว</div>
          )}
          <div className="grid grid-cols-3 gap-2">
            <button onClick={copyDraft} className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-surface-700 hover:bg-surface-600 text-surface-300 text-xs"><Copy size={13} /> {copied ? 'คัดลอกแล้ว' : 'คัดลอก'}</button>
            <button onClick={openEmail} disabled={!recipientEmail} className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-surface-700 hover:bg-surface-600 disabled:opacity-40 text-surface-300 text-xs"><Mail size={13} /> อีเมล</button>
            <button onClick={openLine} className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-[#06c755]/20 hover:bg-[#06c755]/30 text-green-300 text-xs"><Send size={13} /> LINE</button>
          </div>
        </div>
      </div>
    </div>
  )
}
