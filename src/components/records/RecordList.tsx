import React, { useState } from 'react'
import { Trash2, Edit, CheckSquare, Square, X } from 'lucide-react'
import { RecordCard } from './RecordCard'
import { Button } from '../common/Button'
import { useRecordStore } from '../../core/store/recordStore'
import { Record } from '../../core/types/record'

interface RecordListProps {
  records: Record[]
  title?: string
  emptyMessage?: string
}

export function RecordList({ records, title, emptyMessage = 'ไม่มีรายการ' }: RecordListProps) {
  const { selectedRecords, selectMultipleRecords, clearSelection, deleteMultipleRecords } = useRecordStore()
  const [isSelectMode, setIsSelectMode] = useState(false)
  
  const handleSelectAll = () => {
    if (selectedRecords.length === records.length) {
      clearSelection()
    } else {
      selectMultipleRecords(records.map(r => r.id))
    }
  }
  
  const handleDeleteSelected = async () => {
    if (selectedRecords.length === 0) return
    
    const confirmed = window.confirm(`ต้องการลบ ${selectedRecords.length} รายการหรือไม่?`)
    if (confirmed) {
      await deleteMultipleRecords(selectedRecords)
      setIsSelectMode(false)
      clearSelection()
    }
  }
  
  const handleCancelSelection = () => {
    setIsSelectMode(false)
    clearSelection()
  }
  
  if (records.length === 0) {
    return (
      <div className="card flex flex-col items-center justify-center py-12">
        <span className="text-4xl mb-4">📭</span>
        <p className="text-surface-400">{emptyMessage}</p>
      </div>
    )
  }
  
  return (
    <div className="space-y-4">
      {/* Header */}
      {title && (
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <div className="flex items-center gap-2">
            {isSelectMode ? (
              <>
                <span className="text-sm text-surface-400">
                  เลือก {selectedRecords.length} รายการ
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSelectAll}
                >
                  {selectedRecords.length === records.length ? 'ยกเลิกทั้งหมด' : 'เลือกทั้งหมด'}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Trash2 size={16} />}
                  onClick={handleDeleteSelected}
                  disabled={selectedRecords.length === 0}
                >
                  ลบ
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<X size={16} />}
                  onClick={handleCancelSelection}
                >
                  ยกเลิก
                </Button>
              </>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                icon={<CheckSquare size={16} />}
                onClick={() => setIsSelectMode(true)}
              >
                เลือกหลายรายการ
              </Button>
            )}
          </div>
        </div>
      )}
      
      {/* Records */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {records.map((record) => (
          <RecordCard
            key={record.id}
            record={record}
            showCheckbox={isSelectMode}
            isSelected={selectedRecords.includes(record.id)}
          />
        ))}
      </div>
    </div>
  )
}
