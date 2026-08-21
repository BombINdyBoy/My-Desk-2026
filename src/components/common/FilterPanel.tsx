import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { 
  Calendar, Wallet, Target, FileText, Bell, 
  ChevronDown, ChevronUp, X, Filter, Search,
  TrendingUp, TrendingDown, BarChart3, AlertTriangle, Clock,
  CheckSquare, Square, Trash2, Palette, Tag
} from 'lucide-react'
import { useUIStore } from '../../core/store/uiStore'
import { useRecordStore } from '../../core/store/recordStore'
import { useAccountBookStore } from '../../core/store/accountBookStore'
import { useUserStore } from '../../core/store/userStore'
import { useCustomCategoryStore } from '../../core/store/customCategoryStore'
import { useAuthStore } from '../../core/store/authStore'
import { DonutChart } from './DonutChart'
import { formatCurrency } from '../../core/utils/finance'
import { recordsOverlapTime, parseISO, format, isSameDayCheck } from '../../core/utils/date'
import { th } from 'date-fns/locale'
import { filterRecords } from '../../core/utils/recordFilters'

const categories = [
  { id: 'event', icon: <Calendar size={14} />, label: 'เหตุการณ์', color: '#6c5ce7' },
  { id: 'task', icon: <Target size={14} />, label: 'งาน', color: '#00b894' },
  { id: 'finance', icon: <Wallet size={14} />, label: 'การเงิน', color: '#fdcb6e' },
  { id: 'note', icon: <FileText size={14} />, label: 'บันทึก', color: '#74b9ff' },
  { id: 'reminder', icon: <Bell size={14} />, label: 'แจ้งเตือน', color: '#fd79a8' },
]

export function FilterPanel() {
  const { activePage, navMode, isFilterOpen, toggleFilter, filterMode, openRecordForm, selectedFilters, setSelectedFilters, resetFilters } = useUIStore()
  const { records } = useRecordStore()
  const { accountBooks } = useAccountBookStore()
  const { users } = useUserStore()
  const { categories: customCategories } = useCustomCategoryStore()
  const { user: authUser } = useAuthStore()
  const [isExpanded, setIsExpanded] = useState(true)
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false)
  const [showBulkEdit, setShowBulkEdit] = useState(false)
  const { searchQuery, selectedCategories, selectedCustomCategories, selectedUsers, dateStart, dateEnd, showFinanceOnly, showHolidayOverlaps, showAppointmentOverlaps } = selectedFilters

  // Ctrl+F keyboard shortcut to toggle filter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault()
        toggleFilter()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleFilter])

  const toggleCategory = useCallback((cat: string) => {
    setSelectedFilters({ selectedCategories: selectedCategories.includes(cat) ? selectedCategories.filter(c => c !== cat) : [...selectedCategories, cat] })
  }, [selectedCategories, setSelectedFilters])

  const toggleUser = useCallback((userId: string) => {
    setSelectedFilters({ selectedUsers: selectedUsers.includes(userId) ? selectedUsers.filter(u => u !== userId) : [...selectedUsers, userId] })
  }, [selectedUsers, setSelectedFilters])

  const clearFilters = useCallback(() => {
    resetFilters()
  }, [resetFilters])

  const { selectedRecords, toggleRecordSelection, clearSelection, deleteMultipleRecords, updateRecord } = useRecordStore()

  const handleBulkDelete = async () => {
    if (selectedRecords.length === 0) return
    if (!confirm('ต้องการลบ ' + selectedRecords.length + ' รายการหรือไม่?')) return
    await deleteMultipleRecords(selectedRecords)
    clearSelection()
    setIsMultiSelectMode(false)
  }

  const handleBulkChangeCategory = async (category: string) => {
    for (const id of selectedRecords) {
      await updateRecord(id, { category: category as any })
    }
    clearSelection()
    setShowBulkEdit(false)
  }

  const handleBulkChangeColor = async (color: string) => {
    for (const id of selectedRecords) {
      await updateRecord(id, { color })
    }
    clearSelection()
    setShowBulkEdit(false)
  }

  const filteredRecords = useMemo(
    () => filterRecords(records, selectedFilters, authUser?.profileId || 'user1'),
    [records, selectedFilters, authUser?.profileId]
  )

  const totalIncome = useMemo(
    () => filteredRecords.filter(r => r.financeType === 'income').reduce((s, r) => s + (r.amount || 0), 0),
    [filteredRecords]
  )
  const totalExpense = useMemo(
    () => filteredRecords.filter(r => r.financeType === 'expense').reduce((s, r) => s + (r.amount || 0), 0),
    [filteredRecords]
  )
  const hasActiveFilters = useMemo(
    () => Boolean(searchQuery || selectedCategories.length || selectedCustomCategories.length || selectedUsers.length || showFinanceOnly || showHolidayOverlaps || showAppointmentOverlaps || dateStart || dateEnd),
    [searchQuery, selectedCategories, selectedCustomCategories, selectedUsers, showFinanceOnly, showHolidayOverlaps, showAppointmentOverlaps, dateStart, dateEnd]
  )

  // Overlap detection
  const overlappingPairs = useMemo(() => {
    const pairs: Array<{ r1: any; r2: any }> = []
    const eventsWithTime = records.filter(r => r.startDate && r.endDate)
    for (let i = 0; i < eventsWithTime.length; i++) {
      for (let j = i + 1; j < eventsWithTime.length; j++) {
        if (recordsOverlapTime(eventsWithTime[i], eventsWithTime[j])) {
          pairs.push({ r1: eventsWithTime[i], r2: eventsWithTime[j] })
        }
      }
    }
    return pairs
  }, [records])
  
  // Thai holidays (พ.ศ. 2569)
  const thaiHolidays = [
    { date: '2026-01-01', name: 'วันขึ้นปีใหม่' },
    { date: '2026-01-13', name: 'วันเด็กแห่งชาติ' },
    { date: '2026-02-16', name: 'วันมาฆบูชา' },
    { date: '2026-04-06', name: 'วันจักรี' },
    { date: '2026-04-13', name: 'วันสงกรานต์' },
    { date: '2026-04-14', name: 'วันสงกรานต์' },
    { date: '2026-04-15', name: 'วันสงกรานต์' },
    { date: '2026-05-01', name: 'วันแรงงานแห่งชาติ' },
    { date: '2026-05-04', name: 'วันฉัตรมงคล' },
    { date: '2026-05-11', name: 'วันวิสาขบูชา' },
    { date: '2026-06-03', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระราชินี' },
    { date: '2026-07-10', name: 'วันอาสาฬหบูชา' },
    { date: '2026-07-11', name: 'วันเข้าพรรษา' },
    { date: '2026-07-28', name: 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว' },
    { date: '2026-08-12', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระบรมราชชนนีพันปีหลวง / วันแม่แห่งชาติ' },
    { date: '2026-10-13', name: 'วันคล้ายวันสวรรคตพระบาทสมเด็จพระบรมชนกาธิเบศร' },
    { date: '2026-10-23', name: 'วันปิยมหาราช' },
    { date: '2026-10-25', name: 'วัน绹งชาติ' },
    { date: '2026-12-05', name: 'วันคล้ายวันพระบรมราชสมภพพระบาทสมเด็จพระบรมชนกาธิเบศร / วันพ่อแห่งชาติ' },
    { date: '2026-12-10', name: 'วันรัฐธรรมนูญ' },
  ]
  
  // Events on holidays
  const eventsOnHolidays = useMemo(() => {
    return records.filter(r => {
      if (!r.startDate) return false
      const eventDate = r.startDate.split('T')[0]
      return thaiHolidays.some(h => h.date === eventDate)
    }).map(r => {
      const eventDate = r.startDate!.split('T')[0]
      const holiday = thaiHolidays.find(h => h.date === eventDate)
      return { record: r, holiday: holiday! }
    })
  }, [records])

  // Early return AFTER all hooks are declared
  if (filterMode === 'hidden' || !isFilterOpen) return null

  const filterContent = (
    <>
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-surface-700">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-primary-400" />
          <span className="text-sm font-medium text-white">ตัวกรอง</span>
          {hasActiveFilters && (
            <span className="px-1.5 py-0.5 bg-primary-600 text-white text-[10px] rounded-full">
              {filteredRecords.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="p-1 rounded hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"
              title="ล้างตัวกรอง"
            >
              <X size={14} />
            </button>
          )}
          <button
            onClick={filterMode === 'overlay' ? toggleFilter : toggleFilter}
            className="p-1 rounded hover:bg-surface-700 text-surface-400 hover:text-white transition-colors"
            title="ซ่อนตัวกรอง"
          >
            <ChevronUp size={14} />
          </button>
        </div>
      </div>
      
      {isExpanded && (
        <div className="flex-1 overflow-auto p-3 space-y-4">
          {/* Search */}
          <div>
            <label className="block text-xs font-medium text-surface-400 mb-1.5">ค้นหา</label>
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-surface-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSelectedFilters({ searchQuery: e.target.value })}
                placeholder="ค้นหารายการ..."
                className="w-full bg-surface-700 border border-surface-600 rounded-lg pl-8 pr-3 py-1.5 
                           text-sm text-white placeholder-surface-500 focus:outline-none focus:ring-1 
                           focus:ring-primary-500"
              />
            </div>
          </div>

          {/* Date range */}
          <div>
            <label className="block text-xs font-medium text-surface-400 mb-1.5">ช่วงวันที่ของข้อมูล</label>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={dateStart} onChange={e => setSelectedFilters({ dateStart: e.target.value })} className="input text-xs" />
              <input type="date" value={dateEnd} onChange={e => setSelectedFilters({ dateEnd: e.target.value })} className="input text-xs" />
            </div>
          </div>
          
          {/* Categories */}
          <div>
            <label className="block text-xs font-medium text-surface-400 mb-1.5">หมวดหมู่</label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs transition-all ${
                    selectedCategories.includes(cat.id)
                      ? 'bg-primary-600/30 text-primary-400 ring-1 ring-primary-500/50'
                      : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
                  }`}
                >
                  <span style={{ color: cat.color }}>{cat.icon}</span>
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom categories */}
          {customCategories.length > 0 && <div>
            <label className="block text-xs font-medium text-surface-400 mb-1.5">ประเภทกำกับ</label>
            <div className="flex flex-wrap gap-1.5">{customCategories.map(category => <button key={category.id} onClick={() => setSelectedFilters({ selectedCustomCategories: selectedCustomCategories.includes(category.id) ? selectedCustomCategories.filter(id => id !== category.id) : [...selectedCustomCategories, category.id] })} className={`px-2 py-1 rounded-md text-xs ${selectedCustomCategories.includes(category.id) ? 'ring-1 ring-primary-500 bg-primary-600/20 text-primary-300' : 'bg-surface-700 text-surface-400'}`}><span style={{ color: category.color }}>{category.icon}</span> {category.name}</button>)}</div>
          </div>}

          {/* Holiday and appointment overlays */}
          <div className="space-y-1.5">
            <button onClick={() => setSelectedFilters({ showHolidayOverlaps: !showHolidayOverlaps })} className={`w-full text-left px-2 py-1.5 rounded-md text-xs ${showHolidayOverlaps ? 'bg-warning/20 text-warning' : 'bg-surface-700 text-surface-400'}`}>🎉 แสดงรายการที่ทับซ้อนวันหยุด</button>
            <button onClick={() => setSelectedFilters({ showAppointmentOverlaps: !showAppointmentOverlaps })} className={`w-full text-left px-2 py-1.5 rounded-md text-xs ${showAppointmentOverlaps ? 'bg-danger/20 text-danger' : 'bg-surface-700 text-surface-400'}`}>📅 แสดงรายการที่ทับซ้อนนัดหมาย</button>
          </div>

          {/* Users */}
          <div>
            <label className="block text-xs font-medium text-surface-400 mb-1.5">ผู้ใช้งาน</label>
            <div className="flex flex-wrap gap-1.5">
              {users.map((user) => (
                <button
                  key={user.id}
                  onClick={() => toggleUser(user.id)}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs transition-all ${
                    selectedUsers.includes(user.id)
                      ? 'text-white ring-1'
                      : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
                  }`}
                  style={selectedUsers.includes(user.id) ? { backgroundColor: user.color + '30', color: user.color} : undefined}
                >
                  <span>{user.avatar}</span>
                  {user.name}
                </button>
              ))}
            </div>
          </div>

          {/* Finance filter */}
          <div>
            <label className="block text-xs font-medium text-surface-400 mb-1.5">การเงิน</label>
            <button
              onClick={() => setSelectedFilters({ showFinanceOnly: !showFinanceOnly })}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition-all ${
                showFinanceOnly
                  ? 'bg-success/20 text-success ring-1 ring-success/50'
                  : 'bg-surface-700 text-surface-400 hover:text-white'
              }`}
            >
              <BarChart3 size={14} />
              แสดงเฉพาะรายการที่มีข้อมูลการเงิน
            </button>
          </div>
          
          {/* Stats Summary */}
          <div className="bg-surface-700/50 rounded-lg p-3 space-y-2">
            <div className="text-xs font-medium text-surface-400">สรุปผลลัพธ์</div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-surface-400">รายการทั้งหมด</span>
              <span className="text-white font-medium">{filteredRecords.length} / {records.length}</span>
            </div>
            {totalIncome > 0 || totalExpense > 0 ? (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-surface-400 flex items-center gap-1">
                    <TrendingUp size={12} className="text-success" /> รายรับ
                  </span>
                  <span className="text-success font-medium">{formatCurrency(totalIncome)}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-surface-400 flex items-center gap-1">
                    <TrendingDown size={12} className="text-danger" /> รายจ่าย
                  </span>
                  <span className="text-danger font-medium">{formatCurrency(totalExpense)}</span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-surface-600">
                  <span className="text-surface-300 font-medium">คงเหลือ</span>
                  <span className={`font-bold ${totalIncome - totalExpense >= 0 ? 'text-success' : 'text-danger'}`}>
                    {formatCurrency(totalIncome - totalExpense)}
                  </span>
                </div>
              </>
            ) : null}
          </div>
          
          {/* Quick Stats */}
          <div className="bg-surface-700/50 rounded-lg p-3 space-y-2">
            <div className="text-xs font-medium text-surface-400">สถิติด่วน</div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-surface-700 rounded-md p-2 text-center">
                <p className="text-[10px] text-surface-500">เหตุการณ์</p>
                <p className="text-sm font-bold text-primary-400">
                  {filteredRecords.filter(r => r.category === 'event').length}
                </p>
              </div>
              <div className="bg-surface-700 rounded-md p-2 text-center">
                <p className="text-[10px] text-surface-500">งาน</p>
                <p className="text-sm font-bold" style={{ color: '#00b894' }}>
                  {filteredRecords.filter(r => r.category === 'task').length}
                </p>
              </div>
              <div className="bg-surface-700 rounded-md p-2 text-center">
                <p className="text-[10px] text-surface-500">บันทึก</p>
                <p className="text-sm font-bold" style={{ color: '#74b9ff' }}>
                  {filteredRecords.filter(r => r.category === 'note').length}
                </p>
              </div>
              <div className="bg-surface-700 rounded-md p-2 text-center">
                <p className="text-[10px] text-surface-500">แจ้งเตือน</p>
                <p className="text-sm font-bold" style={{ color: '#fd79a8' }}>
                  {filteredRecords.filter(r => r.category === 'reminder').length}
                </p>
              </div>
            </div>
          </div>

          {/* Savings Comparison Donut */}
          {(() => {
            const hasFinanceRecords = filteredRecords.some(r => r.amount !== undefined)
            if (!hasFinanceRecords || users.length < 2) return null

            const userSavings = users.map(user => ({
              ...user,
              income: filteredRecords
                .filter(r => r.owner === user.id && r.financeType === 'income')
                .reduce((s, r) => s + (r.amount || 0), 0),
              expense: filteredRecords
                .filter(r => r.owner === user.id && r.financeType === 'expense')
                .reduce((s, r) => s + (r.amount || 0), 0),
            }))

            const totalIncome = userSavings.reduce((s, u) => s + u.income, 0)
            const totalExpense = userSavings.reduce((s, u) => s + u.expense, 0)
            const totalSaved = totalIncome - totalExpense

            if (totalIncome === 0 && totalExpense === 0) return null

            return (
              <div className="bg-surface-700/50 rounded-lg p-3 space-y-3">
                <div className="text-xs font-medium text-surface-400">🏆 เปรียบเทียบการออม</div>
                <DonutChart
                  segments={userSavings.map(u => ({
                    label: u.name,
                    value: u.income,
                    color: u.color,
                    avatar: u.avatar,
                  }))}
                  size={140}
                  thickness={16}
                  centerLabel="ออมรวม"
                  centerValue={totalSaved.toLocaleString()}
                />
                <div className="space-y-1.5">
                  {userSavings.map(u => (
                    <div key={u.id} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5">
                        <span>{u.avatar}</span>
                        <span style={{ color: u.color }}>{u.name}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-success">+{u.income.toLocaleString()}</span>
                        <span className="text-danger">-{u.expense.toLocaleString()}</span>
                        <span className="font-medium text-white">= {(u.income - u.expense).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })()}

          {/* Records List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-surface-400">รายการที่สร้าง</span>
                <span className="text-[10px] text-surface-500">({filteredRecords.length})</span>
              </div>
              <button
                onClick={() => {
                  setIsMultiSelectMode(!isMultiSelectMode)
                  if (isMultiSelectMode) clearSelection()
                }}
                className={`px-2 py-0.5 rounded text-[10px] transition-all ${
                  isMultiSelectMode
                    ? 'bg-primary-600 text-white'
                    : 'bg-surface-700 text-surface-400 hover:text-white'
                }`}
              >
                {isMultiSelectMode ? 'ยกเลิก' : 'เลือก'}
              </button>
            </div>

            {/* Bulk action toolbar */}
            {isMultiSelectMode && selectedRecords.length > 0 && (
              <div className="flex items-center gap-2 p-2 bg-primary-600/20 border border-primary-500/30 rounded-lg">
                <CheckSquare size={14} className="text-primary-400" />
                <span className="text-xs text-primary-400 font-medium">เลือก {selectedRecords.length} รายการ</span>
                <div className="flex-1" />
                <button onClick={() => setShowBulkEdit(!showBulkEdit)}
                  className="px-2 py-1 bg-surface-700 hover:bg-surface-600 text-surface-300 rounded text-[10px] flex items-center gap-1">
                  <Palette size={10} /> แก้ไข
                </button>
                <button onClick={handleBulkDelete}
                  className="px-2 py-1 bg-danger/20 hover:bg-danger/30 text-danger rounded text-[10px] flex items-center gap-1">
                  <Trash2 size={10} /> ลบ
                </button>
              </div>
            )}

            {/* Bulk edit panel */}
            {isMultiSelectMode && showBulkEdit && selectedRecords.length > 0 && (
              <div className="p-2 bg-surface-700/50 border border-surface-600 rounded-lg space-y-2">
                <div className="text-[10px] font-medium text-surface-400">เปลี่ยนหมวดหมู่</div>
                <div className="flex flex-wrap gap-1">
                  {categories.map(cat => (
                    <button key={cat.id} onClick={() => handleBulkChangeCategory(cat.id)}
                      className="px-2 py-1 bg-surface-700 hover:bg-surface-600 text-surface-300 rounded text-[10px] flex items-center gap-1">
                      <span style={{ color: cat.color }}>{cat.icon}</span> {cat.label}
                    </button>
                  ))}
                </div>
                <div className="text-[10px] font-medium text-surface-400">เปลี่ยนสี</div>
                <div className="flex gap-1">
                  {['#6c5ce7','#00b894','#fd79a8','#fdcb6e','#74b9ff','#a29bfe','#55efc4','#ff7675'].map(c => (
                    <button key={c} onClick={() => handleBulkChangeColor(c)}
                      className="w-6 h-6 rounded-full border-2 border-transparent hover:border-white transition-all"
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-1.5 max-h-[300px] overflow-auto">
              {filteredRecords.length === 0 ? (
                <div className="text-center py-4 text-surface-500 text-xs">
                  ไม่มีรายการ{hasActiveFilters ? 'ที่ตรงกับตัวกรอง' : ''}
                </div>
              ) : (
                filteredRecords.slice(0, 20).map((record) => {
                  const catInfo = categories.find(c => c.id === record.category)
                  const isOverlapping = overlappingPairs.some(
                    p => p.r1.id === record.id || p.r2.id === record.id
                  )
                  const holidayInfo = eventsOnHolidays.find(e => e.record.id === record.id)
                  const isSelected = selectedRecords.includes(record.id)
                  
                  return (
                    <button
                      key={record.id}
                      onClick={() => {
                        if (isMultiSelectMode) {
                          toggleRecordSelection(record.id)
                        } else {
                          openRecordForm(record.category, record.id)
                        }
                      }}
                      className={`w-full text-left p-2 rounded-lg transition-all hover:bg-surface-700 ${
                        isOverlapping ? 'ring-1 ring-danger/50' : ''
                      } ${isSelected ? 'bg-primary-600/20 ring-1 ring-primary-500/50' : ''}`}
                    >
                      <div className="flex items-start gap-2">
                        {isMultiSelectMode && (
                          <div className="mt-1 flex-shrink-0">
                            {isSelected ? (
                              <CheckSquare size={16} className="text-primary-400" />
                            ) : (
                              <Square size={16} className="text-surface-500" />
                            )}
                          </div>
                        )}
                        <div 
                          className="w-1 h-full min-h-[32px] rounded-full flex-shrink-0 mt-0.5"
                          style={{ backgroundColor: record.color || catInfo?.color || '#6c5ce7' }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm">{record.icon || catInfo?.icon || '📅'}</span>
                            <span className="text-xs font-medium text-white truncate">{record.title}</span>
                          </div>
                          {record.startDate && (
                            <div className="flex items-center gap-1 mt-0.5 text-[10px] text-surface-500">
                              <Clock size={10} />
                              {format(parseISO(record.startDate), 'd MMM yy HH:mm', { locale: th })}
                              {record.endDate && (
                                <> - {format(parseISO(record.endDate), 'HH:mm', { locale: th })}</>
                              )}
                            </div>
                          )}
                          <div className="flex items-center gap-1.5 mt-1">
                            <span 
                              className="px-1.5 py-0.5 rounded text-[9px]"
                              style={{ backgroundColor: `${catInfo?.color}20`, color: catInfo?.color }}
                            >
                              {catInfo?.label}
                            </span>
                            {isOverlapping && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] bg-danger/20 text-danger">
                                ซ้อนทับ
                              </span>
                            )}
                            {holidayInfo && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] bg-warning/20 text-warning">
                                🎉 {holidayInfo.holiday.name.substring(0, 15)}...
                              </span>
                            )}
                            {record.amount !== undefined && (
                              <span className={`text-[9px] font-medium ${
                                record.financeType === 'income' ? 'text-success' : 'text-danger'
                              }`}>
                                {record.financeType === 'income' ? '+' : '-'}{record.amount.toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  )
                })
              )}
              {filteredRecords.length > 20 && (
                <div className="text-center py-2 text-[10px] text-surface-500">
                  แสดง 20 จาก {filteredRecords.length} รายการ
                </div>
              )}
            </div>
          </div>
          
          {/* Overlap Detection */}
          {overlappingPairs.length > 0 && (
            <div className="bg-danger/10 border border-danger/30 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-danger">
                <AlertTriangle size={14} />
                อีเว้นต์ที่ซ้อนทับกัน ({overlappingPairs.length})
              </div>
              {overlappingPairs.slice(0, 3).map((pair, idx) => (
                <div key={idx} className="text-xs space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pair.r1.color || '#6c5ce7' }} />
                    <span className="text-surface-300 truncate">{pair.r1.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pair.r2.color || '#fd79a8' }} />
                    <span className="text-surface-300 truncate">{pair.r2.title}</span>
                  </div>
                  {pair.r1.startDate && (
                    <div className="flex items-center gap-1 text-surface-500">
                      <Clock size={10} />
                      {format(parseISO(pair.r1.startDate), 'HH:mm')} - {pair.r1.endDate ? format(parseISO(pair.r1.endDate), 'HH:mm') : '???'},
                      {' '}{format(parseISO(pair.r1.startDate), 'd MMM yyyy', { locale: th })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          
          {/* Events on Holidays */}
          {eventsOnHolidays.length > 0 && (
            <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-warning">
                <Calendar size={14} />
                อีเว้นต์ตรงวันหยุด ({eventsOnHolidays.length})
              </div>
              {eventsOnHolidays.slice(0, 3).map((item, idx) => (
                <div key={idx} className="text-xs space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.record.color || '#fdcb6e' }} />
                    <span className="text-surface-300 truncate">{item.record.title}</span>
                  </div>
                  <div className="text-surface-500">
                    🎉 {item.holiday.name}
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Account Books */}
          {accountBooks.length > 0 && (
            <div className="bg-surface-700/50 rounded-lg p-3 space-y-2">
              <div className="text-xs font-medium text-surface-400">สมุดบัญชี</div>
              {accountBooks.slice(0, 3).map((book) => (
                <div key={book.id} className="flex items-center gap-2 text-xs">
                  <span>{book.icon || '📒'}</span>
                  <span className="text-surface-300 truncate flex-1">{book.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      
      {/* Bottom Dock (only in dock mode) */}
      {navMode === 'dock' && (
        <div className="border-t border-surface-700 p-2">
          <BottomDockInline />
        </div>
      )}
    </>
  )

  // Overlay mode
  if (filterMode === 'overlay') {
    return (
      <div className="fixed inset-y-0 right-0 w-80 bg-surface-800 border-l border-surface-700 
                      shadow-2xl z-50 flex flex-col">
        {filterContent}
      </div>
    )
  }

  // Side mode (default)
  return (
    <div className="h-full flex flex-col bg-surface-800 border-l border-surface-700 w-[280px]">
      {filterContent}
    </div>
  )
}

// Inline dock for right panel
function BottomDockInline() {
  const { activePage, openRecordForm } = useUIStore()
  const iconSize = 14
  
  const getContextActions = () => {
    switch (activePage) {
      case 'calendar':
        return [
          { id: 'add-event', icon: <Calendar size={iconSize} />, label: 'เหตุการณ์', action: () => openRecordForm('event') },
          { id: 'add-task', icon: <FileText size={iconSize} />, label: 'งาน', action: () => openRecordForm('task') },
          { id: 'add-reminder', icon: <Bell size={iconSize} />, label: 'แจ้งเตือน', action: () => openRecordForm('reminder') },
        ]
      case 'finance':
        return [
          { id: 'add-income', icon: <TrendingUp size={iconSize} />, label: 'รายรับ', action: () => openRecordForm('finance') },
          { id: 'add-expense', icon: <TrendingDown size={iconSize} />, label: 'รายจ่าย', action: () => openRecordForm('finance') },
        ]
      case 'projects':
        return [
          { id: 'add-project', icon: <Target size={iconSize} />, label: 'โปรเจกต์', action: () => openRecordForm('goal') },
        ]
      default:
        return [
          { id: 'add-record', icon: <Calendar size={iconSize} />, label: 'รายการ', action: () => openRecordForm() },
          { id: 'add-note', icon: <FileText size={iconSize} />, label: 'บันทึก', action: () => openRecordForm('note') },
        ]
    }
  }
  
  return (
    <div className="flex items-center gap-1">
      {getContextActions().map((item) => (
        <div key={item.id} className="relative group">
          <button
            onClick={item.action}
            className="p-1.5 rounded-lg bg-surface-700 hover:bg-surface-600 
                       text-surface-400 hover:text-white transition-all active:scale-95"
          >
            {item.icon}
          </button>
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 
                          bg-surface-900 text-white text-[10px] rounded whitespace-nowrap
                          opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none
                          border border-surface-600 z-50">
            {item.label}
          </div>
        </div>
      ))}
    </div>
  )
}
