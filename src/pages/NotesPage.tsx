import React from 'react'
import { Plus, FileText } from 'lucide-react'
import { RecordList } from '../components/records/RecordList'
import { Button } from '../components/common/Button'
import { useRecordStore } from '../core/store/recordStore'
import { useUIStore } from '../core/store/uiStore'

export function NotesPage() {
  const { records } = useRecordStore()
  const { openRecordForm } = useUIStore()
  
  // Filter notes and reminders
  const notes = records.filter(r => r.category === 'note')
  const reminders = records.filter(r => r.category === 'reminder')
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">บันทึก & แจ้งเตือน</h1>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            icon={<FileText size={18} />}
            onClick={() => openRecordForm('note')}
          >
            สร้างบันทึก
          </Button>
          <Button
            icon={<Plus size={18} />}
            onClick={() => openRecordForm('reminder')}
          >
            สร้างแจ้งเตือน
          </Button>
        </div>
      </div>
      
      {/* Notes */}
      <RecordList
        records={notes}
        title="📝 บันทึก"
        emptyMessage="ยังไม่มีบันทึก กดปุ่ม 'สร้างบันทึก' เพื่อเริ่มต้น"
      />
      
      {/* Reminders */}
      <RecordList
        records={reminders}
        title="🔔 แจ้งเตือน"
        emptyMessage="ยังไม่มีแจ้งเตือน"
      />
    </div>
  )
}
