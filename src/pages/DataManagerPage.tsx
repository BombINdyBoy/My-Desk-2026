// DataManagerPage.tsx - จัดการข้อมูล
import React, { useState, useMemo } from 'react'
import { Database, Trash2, Plus, Search, Check } from 'lucide-react'
import { useRecordStore } from '../core/store/recordStore'
import { useUserStore } from '../core/store/userStore'
import { RecordCategory } from '../core/types/record'

type DataType = 'all' | 'records' | 'users' | 'groups'

export function DataManagerPage() {
  const { records, deleteRecord, addRecord } = useRecordStore()
  const { users, groups } = useUserStore()
  
  const [dataType, setDataType] = useState<DataType>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)
  const [showAddTestData, setShowAddTestData] = useState(false)

  // Filter Data
  const filteredData = useMemo(() => {
    let result: any[] = []
    
    if (dataType === 'all' || dataType === 'records') {
      result = [...result, ...records.map(r => ({ ...r, _type: 'record' }))]
    }
    if (dataType === 'all' || dataType === 'users') {
      result = [...result, ...users.map(u => ({ ...u, _type: 'user' }))]
    }
    if (dataType === 'all' || dataType === 'groups') {
      result = [...result, ...groups.map(g => ({ ...g, _type: 'group' }))]
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(item => {
        if (item._type === 'record') return item.title?.toLowerCase().includes(query)
        if (item._type === 'user') return item.name?.toLowerCase().includes(query)
        if (item._type === 'group') return item.name?.toLowerCase().includes(query)
        return false
      })
    }
    
    return result
  }, [records, users, groups, dataType, searchQuery])

  const stats = {
    records: records.length,
    users: users.length,
    groups: groups.length,
    total: records.length + users.length + groups.length,
  }

  const handleDeleteSelected = async () => {
    for (const id of selectedItems) {
      const item = filteredData.find(d => d.id === id)
      if (item?._type === 'record') {
        await deleteRecord(id)
      }
    }
    setSelectedItems([])
    setShowConfirmDelete(false)
  }

  const handleClearAll = async () => {
    for (const record of records) {
      await deleteRecord(record.id)
    }
    setShowConfirmDelete(false)
  }

  const handleAddTestData = async () => {
    const testRecords = [
      { title: '💰 เงินเดือนสิงหาคม', category: 'finance' as RecordCategory, amount: 25000, financeType: 'income' as const },
      { title: '☕ ซื้อกาแฟ', category: 'finance' as RecordCategory, amount: 65, financeType: 'expense' as const },
      { title: '🍜 กินข้าวเที่ยง', category: 'finance' as RecordCategory, amount: 120, financeType: 'expense' as const },
      { title: '🚗 ค่าแท็กซี่', category: 'finance' as RecordCategory, amount: 150, financeType: 'expense' as const },
      { title: '💡 จ่ายค่าไฟ', category: 'finance' as RecordCategory, amount: 1500, financeType: 'expense' as const },
      { title: '📱 ค่าอินเตอร์เน็ต', category: 'finance' as RecordCategory, amount: 599, financeType: 'expense' as const },
      { title: '💳 จ่ายบิลบัตรเครดิต', category: 'finance' as RecordCategory, amount: 3500, financeType: 'expense' as const },
      { title: '💰 โอนเก็บ', category: 'finance' as RecordCategory, amount: 1000, financeType: 'expense' as const },
      { title: '📝 ประชุมทีมพรุ่งนี้', category: 'note' as RecordCategory },
      { title: '☑️ ส่งรายงานวันศุกร์', category: 'task' as RecordCategory },
      { title: '📅 นัดหมอฟัน', category: 'event' as RecordCategory },
    ]
    
    for (const record of testRecords) {
      await addRecord({
        ...record,
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        createdBy: 'ธนวัฒน์ (ทดสอบ)',
      })
    }
    setShowAddTestData(false)
  }

  return (
    <div className="h-full flex flex-col bg-surface-900">
      {/* Header */}
      <div className="p-4 border-b border-surface-700">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Database size={20} />
            จัดการข้อมูล
          </h1>
          <div className="flex gap-2">
            <button
              onClick={() => setShowAddTestData(true)}
              className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs transition-colors"
            >
              <Plus size={14} />
              เพิ่มข้อมูลทดสอบ
            </button>
            <button
              onClick={() => setShowConfirmDelete(true)}
              className="flex items-center gap-1 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs transition-colors"
            >
              <Trash2 size={14} />
              ลบทั้งหมด
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          <div className="bg-surface-800 rounded-xl p-2 text-center border border-surface-700">
            <div className="text-lg font-bold text-white">{stats.total}</div>
            <div className="text-[10px] text-surface-400">ทั้งหมด</div>
          </div>
          <div className="bg-surface-800 rounded-xl p-2 text-center border border-surface-700">
            <div className="text-lg font-bold text-blue-400">{stats.records}</div>
            <div className="text-[10px] text-surface-400">รายการ</div>
          </div>
          <div className="bg-surface-800 rounded-xl p-2 text-center border border-surface-700">
            <div className="text-lg font-bold text-purple-400">{stats.users}</div>
            <div className="text-[10px] text-surface-400">ผู้ใช้</div>
          </div>
          <div className="bg-surface-800 rounded-xl p-2 text-center border border-surface-700">
            <div className="text-lg font-bold text-amber-400">{stats.groups}</div>
            <div className="text-[10px] text-surface-400">กลุ่ม</div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-3">
          {[
            { id: 'all' as DataType, label: 'ทั้งหมด' },
            { id: 'records' as DataType, label: 'รายการ' },
            { id: 'users' as DataType, label: 'ผู้ใช้' },
            { id: 'groups' as DataType, label: 'กลุ่ม' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setDataType(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${
                dataType === tab.id
                  ? 'bg-primary-600/30 text-primary-400 border border-primary-500/50'
                  : 'bg-surface-800 text-surface-400 border border-surface-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            placeholder="ค้นหาข้อมูล..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
          />
        </div>
      </div>

      {/* Data List */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredData.length === 0 ? (
          <div className="text-center py-12">
            <Database size={48} className="mx-auto text-surface-600 mb-4" />
            <p className="text-surface-400">ไม่มีข้อมูล</p>
            <p className="text-sm text-surface-500 mt-2">กดปุ่ม "เพิ่มข้อมูลทดสอบ" เพื่อเริ่มต้น</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredData.map(item => (
              <div
                key={item.id}
                className="bg-surface-800 rounded-xl p-3 border border-surface-700 hover:border-surface-600 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">
                    {item._type === 'record' ? '📋' : item._type === 'user' ? '👤' : '🏠'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-white truncate">
                      {item.title || item.name}
                    </div>
                    <div className="text-xs text-surface-400 truncate">
                      {item._type === 'record' ? item.category : 
                       item._type === 'user' ? item.role : 
                       `${item.members?.length || 0} คน`}
                    </div>
                  </div>
                  {item._type === 'record' && item.amount && (
                    <div className={`font-bold text-sm ${
                      item.financeType === 'income' ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {item.financeType === 'income' ? '+' : '-'}฿{item.amount.toLocaleString()}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirm Delete Modal */}
      {showConfirmDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface-800 rounded-2xl w-full max-w-md border border-surface-700">
            <div className="p-4 border-b border-surface-700">
              <h2 className="text-lg font-bold text-white">ยืนยันการลบ</h2>
            </div>
            <div className="p-4">
              <p className="text-sm text-surface-300">ต้องการลบข้อมูลทั้งหมด?</p>
              <p className="text-xs text-red-400 mt-2">⚠️ การลบนี้ไม่สามารถย้อนกลับได้</p>
            </div>
            <div className="p-4 border-t border-surface-700 flex gap-2">
              <button
                onClick={() => setShowConfirmDelete(false)}
                className="flex-1 py-2 bg-surface-700 hover:bg-surface-600 text-white rounded-xl text-sm"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleClearAll}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm"
              >
                ลบ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Test Data Modal */}
      {showAddTestData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface-800 rounded-2xl w-full max-w-md border border-surface-700">
            <div className="p-4 border-b border-surface-700">
              <h2 className="text-lg font-bold text-white">เพิ่มข้อมูลทดสอบ</h2>
            </div>
            <div className="p-4">
              <p className="text-sm text-surface-300">จะเพิ่มข้อมูลทดสอบ 11 รายการ</p>
            </div>
            <div className="p-4 border-t border-surface-700 flex gap-2">
              <button
                onClick={() => setShowAddTestData(false)}
                className="flex-1 py-2 bg-surface-700 hover:bg-surface-600 text-white rounded-xl text-sm"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleAddTestData}
                className="flex-1 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm"
              >
                เพิ่มข้อมูล
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DataManagerPage
