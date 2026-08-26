import React, { useState, useMemo } from 'react'
import { Plus, FileText, Trash2, Edit, Calendar, Wallet, Target, Bell, Clock, ChevronDown, ChevronUp, Search, Filter } from 'lucide-react'
import { useRecordStore } from '../core/store/recordStore'
import { useUIStore } from '../core/store/uiStore'
import { useUserStore } from '../core/store/userStore'
import { useChallengeStore } from '../core/store/challengeStore'
import { Record as RecordType } from '../core/types/record'
import { format, parseISO } from 'date-fns'
import { th } from 'date-fns/locale'

const categoryConfig: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  event: { icon: <Calendar size={14} />, label: 'เหตุการณ์', color: '#6c5ce7' },
  task: { icon: <Target size={14} />, label: 'งาน', color: '#00b894' },
  finance: { icon: <Wallet size={14} />, label: 'การเงิน', color: '#fdcb6e' },
  note: { icon: <FileText size={14} />, label: 'บันทึก', color: '#74b9ff' },
  reminder: { icon: <Bell size={14} />, label: 'แจ้งเตือน', color: '#fd79a8' },
}

export function NotesPage() {
  const { records, deleteRecord } = useRecordStore()
  const { openRecordForm } = useUIStore()
  const { users } = useUserStore()
  const { entries: challengeEntries } = useChallengeStore()

  const { selectedSidebarCards } = useUIStore()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Filter records
  const filteredRecords = useMemo(() => {
    let result = [...records]
    
    // Filter by sidebar card selection
    if (selectedSidebarCards.length > 0) {
      result = result.filter(r => selectedSidebarCards.includes(r.id))
    }
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      result = result.filter(r => 
        r.title.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q) ||
        r.content?.toLowerCase().includes(q)
      )
    }
    
    if (selectedCategory) {
      result = result.filter(r => r.category === selectedCategory)
    }
    
    // Sort by createdAt descending (newest first)
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [records, searchQuery, selectedCategory, selectedSidebarCards])

  // Get challenge progress for a record
  const getChallengeProgress = (record: RecordType) => {
    if (!record.challengeType || !record.startDate || !record.endDate) return null
    
    let total = 0
    const userTotals: { userId: string; userName: string; userColor: string; total: number }[] = []
    
    const start = new Date(record.startDate)
    const end = new Date(record.endDate)
    const cur = new Date(start)
    
    while (cur <= end) {
      const dk = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`
      const dayEntries = challengeEntries.filter(e => e.eventId === record.id && e.entryDate === dk)
      
      for (const entry of dayEntries) {
        const val = entry.numericValue || 0
        total += val
        
        const existing = userTotals.find(u => u.userId === entry.userId)
        if (existing) {
          existing.total += val
        } else {
          const user = users.find(u => u.id === entry.userId)
          userTotals.push({
            userId: entry.userId,
            userName: user?.name || entry.userId,
            userColor: user?.color || '#94a3b8',
            total: val,
          })
        }
      }
      
      cur.setDate(cur.getDate() + 1)
    }
    
    return {
      total,
      target: record.targetValue || 0,
      userTotals,
      progress: record.targetValue ? Math.min(100, (total / record.targetValue) * 100) : 0,
    }
  }

  const handleDelete = (record: RecordType) => {
    if (window.confirm(`ลบรายการ "${record.title}" หรือไม่?`)) {
      deleteRecord(record.id)
    }
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <h1 className="text-xl font-bold text-white">📋 รายการทั้งหมด</h1>
        <div className="flex gap-2">
          <button
            onClick={() => openRecordForm('event')}
            className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
          >
            <Plus size={14} /> สร้างรายการ
          </button>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex items-center gap-2 mb-4 shrink-0">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหารายการ..."
            className="w-full bg-surface-800 border border-surface-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-surface-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
        </div>
        <div className="flex gap-1">
          {Object.entries(categoryConfig).map(([key, config]) => (
            <button
              key={key}
              onClick={() => setSelectedCategory(selectedCategory === key ? null : key)}
              className={`px-2 py-1.5 rounded-lg text-xs flex items-center gap-1 transition-all ${
                selectedCategory === key
                  ? 'text-white'
                  : 'bg-surface-800 text-surface-400 hover:text-white hover:bg-surface-700'
              }`}
              style={selectedCategory === key ? { backgroundColor: config.color + '40', color: config.color } : undefined}
            >
              {config.icon}
              <span className="hidden sm:inline">{config.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Records List */}
      <div className="flex-1 overflow-auto space-y-2">
        {filteredRecords.length === 0 ? (
          <div className="text-center py-12 text-surface-500">
            <FileText size={32} className="mx-auto mb-3 opacity-50" />
            <p className="text-sm">ไม่มีรายการ</p>
            <button
              onClick={() => openRecordForm('event')}
              className="mt-3 text-primary-400 hover:text-primary-300 text-sm"
            >
              + สร้างรายการแรก
            </button>
          </div>
        ) : (
          filteredRecords.map((record, index) => {
            const catConfig = categoryConfig[record.category]
            const isExpanded = expandedId === record.id
            const challengeProgress = getChallengeProgress(record)

            return (
              <div
                key={record.id}
                className="bg-surface-800 rounded-xl border border-surface-700 hover:border-surface-600 transition-all"
              >
                {/* Record Header */}
                <div className="flex items-center gap-3 p-3">
                  {/* Order number */}
                  <span className="text-xs text-surface-500 w-6 text-center shrink-0">
                    {index + 1}
                  </span>

                  {/* Color bar */}
                  <div
                    className="w-1 h-10 rounded-full shrink-0"
                    style={{ backgroundColor: record.color || catConfig?.color || '#6c5ce7' }}
                  />

                  {/* Main content */}
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : record.id)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{record.icon || catConfig?.icon || '📄'}</span>
                      <span className="text-sm font-medium text-white truncate">{record.title}</span>
                      {record.challengeType && (
                        <span className="px-1.5 py-0.5 text-[9px] bg-primary-600/20 text-primary-400 rounded">
                          🎯 เป้าหมาย
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className="px-1.5 py-0.5 rounded text-[9px]"
                        style={{ backgroundColor: `${catConfig?.color}20`, color: catConfig?.color }}
                      >
                        {catConfig?.label}
                      </span>
                      {record.startDate && (
                        <span className="text-[10px] text-surface-500 flex items-center gap-1">
                          <Calendar size={10} />
                          {format(parseISO(record.startDate), 'd MMM yy', { locale: th })}
                          {record.endDate && ` – ${format(parseISO(record.endDate), 'd MMM yy', { locale: th })}`}
                        </span>
                      )}
                      {record.amount !== undefined && (
                        <span className={`text-[10px] font-medium ${
                          record.financeType === 'income' ? 'text-success' : 'text-danger'
                        }`}>
                          {record.financeType === 'income' ? '+' : '-'}{record.amount.toLocaleString()} ฿
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Progress badge (for challenges) */}
                  {challengeProgress && (
                    <div className="text-right shrink-0">
                      <div className="text-xs font-medium text-white">
                        {challengeProgress.total.toLocaleString()}/{challengeProgress.target.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-surface-500">
                        {challengeProgress.progress.toFixed(0)}%
                      </div>
                    </div>
                  )}

                  {/* Expand toggle */}
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : record.id)}
                    className="p-1 rounded hover:bg-surface-700 text-surface-400 hover:text-white transition-colors shrink-0"
                  >
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>

                  {/* Action buttons */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); openRecordForm(record.category, record.id) }}
                      className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-primary-400 transition-colors"
                      title="แก้ไข"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(record) }}
                      className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-danger transition-colors"
                      title="ลบ"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-3 pb-3 pt-1 border-t border-surface-700 space-y-2">
                    {/* Description */}
                    {record.description && (
                      <p className="text-xs text-surface-400">{record.description}</p>
                    )}

                    {/* Challenge Progress Details */}
                    {challengeProgress && challengeProgress.userTotals.length > 0 && (
                      <div className="bg-surface-700/50 rounded-lg p-2 space-y-2">
                        <div className="text-[10px] font-medium text-surface-400">ความคืบหน้ารายคน</div>
                        {challengeProgress.userTotals.map(up => (
                          <div key={up.userId} className="flex items-center gap-2 text-xs">
                            <span style={{ color: up.userColor }}>{up.userName}</span>
                            <div className="flex-1 h-1 bg-surface-600 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.min(100, (up.total / challengeProgress.target) * 100)}%`,
                                  backgroundColor: up.userColor
                                }}
                              />
                            </div>
                            <span className="text-surface-400">{up.total.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Content (for notes) */}
                    {record.content && (
                      <div className="bg-surface-700/50 rounded-lg p-2">
                        <div className="text-[10px] font-medium text-surface-400 mb-1">เนื้อหา</div>
                        <p className="text-xs text-surface-300 whitespace-pre-wrap">{record.content}</p>
                      </div>
                    )}

                    {/* Metadata */}
                    <div className="flex items-center gap-4 text-[10px] text-surface-500">
                      <span>สร้าง: {format(parseISO(record.createdAt), 'd MMM yy HH:mm', { locale: th })}</span>
                      <span>อัพเดท: {format(parseISO(record.updatedAt), 'd MMM yy HH:mm', { locale: th })}</span>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}

        {/* Summary */}
        {filteredRecords.length > 0 && (
          <div className="text-center py-3 text-xs text-surface-500">
            แสดง {filteredRecords.length} รายการ
          </div>
        )}
      </div>
    </div>
  )
}
