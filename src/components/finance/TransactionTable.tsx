// TransactionTable.tsx — Desktop Grouped Transaction Table
// ตารางธุรกรรมจัดกลุ่ม 4 แบบ สำหรับผู้จัดการ/นักบัญชี

import React, { useState, useMemo } from 'react'
import { 
  ChevronDown, ChevronRight, Calendar, Wallet, User, 
  Building2, ArrowUpCircle, ArrowDownCircle, ArrowRightLeft,
  Search, Filter, Download
} from 'lucide-react'
import { Record as AppRecord, RecordType, RecordSubType } from '../../core/types/record'
import { useAuthStore } from '../../core/store/authStore'

// ============ Types ============
type GroupMode = 'byDate' | 'byCategory' | 'byAccount' | 'byPerson'

interface TransactionItem {
  id: string
  date: string
  description: string
  amount: number
  type: 'income' | 'expense' | 'transfer'
  category: string
  account: string
  person: string
  record?: AppRecord
}

interface TransactionGroup {
  key: string
  label: string
  icon: React.ReactNode
  items: TransactionItem[]
  totalIncome: number
  totalExpense: number
  netAmount: number
}

interface TransactionTableProps {
  records: AppRecord[]
  onRecordClick?: (record: AppRecord) => void
  showExport?: boolean
}

// ============ Helper Functions ============
const formatCurrency = (amount: number) => 
  new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB', minimumFractionDigits: 0 }).format(amount)

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr)
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })
}

const formatDateGroup = (dateStr: string) => {
  const d = new Date(dateStr)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  
  if (d.toDateString() === today.toDateString()) return 'วันนี้'
  if (d.toDateString() === yesterday.toDateString()) return 'เมื่อวาน'
  
  return d.toLocaleDateString('th-TH', { 
    weekday: 'long', 
    day: 'numeric', 
    month: 'short' 
  })
}

// Category labels
const CATEGORY_LABELS: { [key: string]: { label: string; icon: string } } = {
  food: { label: 'อาหาร', icon: '🍜' },
  transport: { label: 'เดินทาง', icon: '🚗' },
  bills: { label: 'ค่าสาธารณูปโภค', icon: '🏠' },
  phone: { label: 'โทรศัพท์/เน็ต', icon: '📱' },
  shopping: { label: 'ช้อปปิ้ง', icon: '🛒' },
  health: { label: 'สุขภาพ', icon: '🏥' },
  education: { label: 'การศึกษา', icon: '📚' },
  credit_card: { label: 'ชำระบัตรเครดิต', icon: '💳' },
  salary: { label: 'เงินเดือน', icon: '💵' },
  freelance: { label: 'งานพิเศษ', icon: '💼' },
  transfer: { label: 'โอนเงิน', icon: '🔄' },
  other: { label: 'อื่นๆ', icon: '📦' },
}

// ============ Main Component ============
export function TransactionTable({ records, onRecordClick, showExport = true }: TransactionTableProps) {
  const [groupMode, setGroupMode] = useState<GroupMode>('byDate')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())
  const [selectedType, setSelectedType] = useState<'all' | 'income' | 'expense' | 'transfer'>('all')

  // Convert records to transactions
  const transactions: TransactionItem[] = useMemo(() => {
    return records
      .filter(r => r.category === 'finance' || r.amount !== undefined)
      .map(r => ({
        id: r.id,
        date: r.startDate || r.createdAt,
        description: r.title,
        amount: r.amount || 0,
        type: (r.financeType as 'income' | 'expense' | 'transfer') || 'expense',
        category: r.description || 'other',
        account: r.bankName || 'เงินสด',
        person: r.createdBy || 'ไม่ระบุ',
        record: r,
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [records])

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    let result = transactions
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(t => 
        t.description.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query) ||
        t.account.toLowerCase().includes(query) ||
        t.person.toLowerCase().includes(query)
      )
    }
    
    // Type filter
    if (selectedType !== 'all') {
      result = result.filter(t => t.type === selectedType)
    }
    
    return result
  }, [transactions, searchQuery, selectedType])

  // Group transactions
  const groups: TransactionGroup[] = useMemo(() => {
    const groupMap = new Map<string, TransactionGroup>()
    
    filteredTransactions.forEach(t => {
      let key: string
      let label: string
      let icon: React.ReactNode
      
      switch (groupMode) {
        case 'byDate':
          key = t.date.split('T')[0]
          label = formatDateGroup(t.date)
          icon = <Calendar size={14} className="text-primary-400" />
          break
        case 'byCategory':
          key = t.category
          const catInfo = CATEGORY_LABELS[t.category] || CATEGORY_LABELS.other
          label = `${catInfo.icon} ${catInfo.label}`
          icon = <Wallet size={14} className="text-primary-400" />
          break
        case 'byAccount':
          key = t.account
          label = t.account
          icon = <Building2 size={14} className="text-primary-400" />
          break
        case 'byPerson':
          key = t.person
          label = t.person
          icon = <User size={14} className="text-primary-400" />
          break
      }
      
      if (!groupMap.has(key)) {
        groupMap.set(key, {
          key,
          label,
          icon,
          items: [],
          totalIncome: 0,
          totalExpense: 0,
          netAmount: 0,
        })
      }
      
      const group = groupMap.get(key)!
      group.items.push(t)
      
      if (t.type === 'income') {
        group.totalIncome += t.amount
      } else if (t.type === 'expense') {
        group.totalExpense += t.amount
      }
      group.netAmount = group.totalIncome - group.totalExpense
    })
    
    return Array.from(groupMap.values())
  }, [filteredTransactions, groupMode])

  // Toggle group expansion
  const toggleGroup = (key: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  // Expand all / Collapse all
  const expandAll = () => {
    setExpandedGroups(new Set(groups.map(g => g.key)))
  }
  
  const collapseAll = () => {
    setExpandedGroups(new Set())
  }

  // Summary stats
  const summary = useMemo(() => {
    const totalIncome = filteredTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
    const totalExpense = filteredTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
    return { totalIncome, totalExpense, net: totalIncome - totalExpense }
  }, [filteredTransactions])

  // Export to CSV
  const exportCSV = () => {
    const headers = ['วันที่', 'รายการ', 'ประเภท', 'จำนวนเงิน', 'หมวดหมู่', 'บัญชี', 'ผู้ทำรายการ']
    const rows = filteredTransactions.map(t => [
      formatDate(t.date),
      t.description,
      t.type === 'income' ? 'รายรับ' : t.type === 'expense' ? 'รายจ่าย' : 'โอนเงิน',
      t.amount.toString(),
      CATEGORY_LABELS[t.category]?.label || t.category,
      t.account,
      t.person,
    ])
    
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  return (
    <div className="flex flex-col h-full bg-surface-900 rounded-2xl border border-surface-700 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-surface-700">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            📊 รายการธุรกรรม
            <span className="text-sm font-normal text-surface-400">
              ({filteredTransactions.length} รายการ)
            </span>
          </h2>
          
          {showExport && (
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 px-3 py-1.5 text-xs bg-surface-700 hover:bg-surface-600 text-surface-300 rounded-lg transition-colors"
            >
              <Download size={12} />
              ส่งออก CSV
            </button>
          )}
        </div>
        
        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-3 mb-3">
          <div className="bg-surface-800 rounded-xl p-3">
            <div className="text-xs text-surface-400 mb-1">📈 รายรับ</div>
            <div className="text-lg font-bold text-green-400">{formatCurrency(summary.totalIncome)}</div>
          </div>
          <div className="bg-surface-800 rounded-xl p-3">
            <div className="text-xs text-surface-400 mb-1">📉 รายจ่าย</div>
            <div className="text-lg font-bold text-red-400">{formatCurrency(summary.totalExpense)}</div>
          </div>
          <div className="bg-surface-800 rounded-xl p-3">
            <div className="text-xs text-surface-400 mb-1">💰 คงเหลือ</div>
            <div className={`text-lg font-bold ${summary.net >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
              {formatCurrency(summary.net)}
            </div>
          </div>
        </div>
        
        {/* Filters */}
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="flex-1 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              placeholder="ค้นหารายการ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
            />
          </div>
          
          {/* Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as any)}
            className="px-3 py-2 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
          >
            <option value="all">ทุกประเภท</option>
            <option value="income">📈 รายรับ</option>
            <option value="expense">📉 รายจ่าย</option>
            <option value="transfer">🔄 โอนเงิน</option>
          </select>
        </div>
      </div>
      
      {/* Group Mode Selector */}
      <div className="px-4 py-2 border-b border-surface-700 flex items-center gap-2">
        <span className="text-xs text-surface-400">จัดกลุ่ม:</span>
        {[
          { mode: 'byDate' as GroupMode, label: '📅 วันที่' },
          { mode: 'byCategory' as GroupMode, label: '📂 หมวด' },
          { mode: 'byAccount' as GroupMode, label: '🏦 บัญชี' },
          { mode: 'byPerson' as GroupMode, label: '👤 คน' },
        ].map(opt => (
          <button
            key={opt.mode}
            onClick={() => setGroupMode(opt.mode)}
            className={`px-3 py-1 rounded-lg text-xs transition-all ${
              groupMode === opt.mode
                ? 'bg-primary-600/30 text-primary-400 border border-primary-500/50'
                : 'bg-surface-800 text-surface-400 border border-surface-700 hover:bg-surface-700'
            }`}
          >
            {opt.label}
          </button>
        ))}
        
        <div className="flex-1" />
        
        {/* Expand/Collapse */}
        <button
          onClick={expandAll}
          className="text-xs text-surface-400 hover:text-white transition-colors"
        >
          ทั้งหมด
        </button>
        <span className="text-surface-600">|</span>
        <button
          onClick={collapseAll}
          className="text-xs text-surface-400 hover:text-white transition-colors"
        >
          ย่อ
        </button>
      </div>
      
      {/* Transaction List */}
      <div className="flex-1 overflow-y-auto p-4">
        {groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-surface-500">
            <Wallet size={32} className="mb-2 opacity-50" />
            <span className="text-sm">ยังไม่มีรายการธุรกรรม</span>
          </div>
        ) : (
          <div className="space-y-2">
            {groups.map(group => (
              <TransactionGroupComponent
                key={group.key}
                group={group}
                isExpanded={expandedGroups.has(group.key)}
                onToggle={() => toggleGroup(group.key)}
                onRecordClick={onRecordClick}
              />
            ))}
          </div>
        )}
      </div>
      
      {/* Footer */}
      <div className="px-4 py-2 border-t border-surface-700 text-xs text-surface-500">
        💡 คลิกที่กลุ่มเพื่อเปิด/ปิด • คลิกรายการเพื่อดูรายละเอียด
      </div>
    </div>
  )
}

// ============ Transaction Group Component ============
interface TransactionGroupComponentProps {
  group: TransactionGroup
  isExpanded: boolean
  onToggle: () => void
  onRecordClick?: (record: AppRecord) => void
}

function TransactionGroupComponent({ group, isExpanded, onToggle, onRecordClick }: TransactionGroupComponentProps) {
  return (
    <div className="bg-surface-800 rounded-xl border border-surface-700 overflow-hidden">
      {/* Group Header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface-700/50 transition-colors"
      >
        {isExpanded ? (
          <ChevronDown size={16} className="text-surface-400" />
        ) : (
          <ChevronRight size={16} className="text-surface-400" />
        )}
        
        {group.icon}
        
        <span className="text-sm font-medium text-white flex-1 text-left">{group.label}</span>
        
        <span className="text-xs text-surface-400">{group.items.length} รายการ</span>
        
        <div className="flex items-center gap-3 ml-4">
          {group.totalIncome > 0 && (
            <span className="text-xs text-green-400">+{formatCurrency(group.totalIncome)}</span>
          )}
          {group.totalExpense > 0 && (
            <span className="text-xs text-red-400">-{formatCurrency(group.totalExpense)}</span>
          )}
          <span className={`text-sm font-bold ${group.netAmount >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
            {group.netAmount >= 0 ? '+' : ''}{formatCurrency(group.netAmount)}
          </span>
        </div>
      </button>
      
      {/* Group Items */}
      {isExpanded && (
        <div className="border-t border-surface-700">
          {group.items.map(item => (
            <TransactionRow
              key={item.id}
              item={item}
              onClick={() => item.record && onRecordClick?.(item.record)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ============ Transaction Row Component ============
interface TransactionRowProps {
  item: TransactionItem
  onClick?: () => void
}

function TransactionRow({ item, onClick }: TransactionRowProps) {
  const typeIcon = item.type === 'income' ? (
    <ArrowUpCircle size={14} className="text-green-400" />
  ) : item.type === 'expense' ? (
    <ArrowDownCircle size={14} className="text-red-400" />
  ) : (
    <ArrowRightLeft size={14} className="text-blue-400" />
  )
  
  const typeColor = item.type === 'income' ? 'text-green-400' : 
                    item.type === 'expense' ? 'text-red-400' : 'text-blue-400'
  
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-surface-700/30 transition-colors border-b border-surface-700/50 last:border-0"
    >
      <div className="w-8 h-8 rounded-lg bg-surface-700 flex items-center justify-center">
        {typeIcon}
      </div>
      
      <div className="flex-1 min-w-0 text-left">
        <div className="text-sm text-white truncate">{item.description}</div>
        <div className="text-xs text-surface-400 flex items-center gap-2">
          <span>{formatDate(item.date)}</span>
          <span>•</span>
          <span>{item.account}</span>
          <span>•</span>
          <span>{item.person}</span>
        </div>
      </div>
      
      <div className={`text-sm font-bold ${typeColor}`}>
        {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
      </div>
    </button>
  )
}

export default TransactionTable
