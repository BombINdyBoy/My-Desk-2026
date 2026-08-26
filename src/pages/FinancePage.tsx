// FinancePage.tsx - เลขาการเงินส่วนตัว
// ออกแบบใหม่ให้เรียบง่าย เข้าใจง่าย ไม่สับสน

import React, { useState, useMemo } from 'react'
import { useRecordStore } from '../core/store/recordStore'
import { useAuthStore } from '../core/store/authStore'
import { useUIStore } from '../core/store/uiStore'
import { Record as AppRecord, FinanceType } from '../core/types/record'
import { TransactionTable } from '../components/finance/TransactionTable'
import { 
  Wallet, TrendingUp, TrendingDown, ArrowRightLeft, Target, 
  Plus, Search, Filter, ChevronLeft, ChevronRight, Calendar,
  CreditCard, Banknote, Smartphone, Home, ShoppingBag, Gift,
  Car, Stethoscope, GraduationCap, Plane, Coffee
} from 'lucide-react'

// ========== Types ==========
type FinanceTab = 'overview' | 'income' | 'expenses' | 'savings' | 'goals'
type ViewMode = 'simple' | 'detailed'

interface AccountGroup {
  id: string
  name: string
  icon: React.ReactNode
  color: string
  total: number
  count: number
}

interface TransactionItem {
  id: string
  date: string
  description: string
  amount: number
  type: 'income' | 'expense' | 'transfer'
  category: string
  account: string
  createdBy: string
  notes?: string
}

// ========== Categories with Icons ==========
const EXPENSE_CATEGORIES = [
  { id: 'food', label: 'อาหาร', icon: <Coffee size={16} />, color: '#f59e0b' },
  { id: 'transport', label: 'เดินทาง', icon: <Car size={16} />, color: '#3b82f6' },
  { id: 'bills', label: 'ค่าสาธารณูปโภค', icon: <Home size={16} />, color: '#8b5cf6' },
  { id: 'phone', label: 'โทรศัพท์/อินเตอร์เน็ต', icon: <Smartphone size={16} />, color: '#06b6d4' },
  { id: 'shopping', label: 'ช้อปปิ้ง', icon: <ShoppingBag size={16} />, color: '#ec4899' },
  { id: 'credit_card', label: 'ชำระบัตรเครดิต', icon: <CreditCard size={16} />, color: '#f97316' },
  { id: 'health', label: 'สุขภาพ', icon: <Stethoscope size={16} />, color: '#10b981' },
  { id: 'education', label: 'การศึกษา', icon: <GraduationCap size={16} />, color: '#6366f1' },
  { id: 'gift', label: 'ของขวัญ', icon: <Gift size={16} />, color: '#ec4899' },
  { id: 'other', label: 'อื่นๆ', icon: <Wallet size={16} />, color: '#64748b' },
]

const INCOME_CATEGORIES = [
  { id: 'salary', label: 'เงินเดือน', icon: <Banknote size={16} />, color: '#10b981' },
  { id: 'freelance', label: 'งานพิเศษ', icon: <Wallet size={16} />, color: '#3b82f6' },
  { id: 'investment', label: 'ผลตอบแทน', icon: <TrendingUp size={16} />, color: '#8b5cf6' },
  { id: 'other', label: 'อื่นๆ', icon: <Wallet size={16} />, color: '#64748b' },
]

// ========== Main Component ==========
export function FinancePage() {
  const { records } = useRecordStore()
  const { user } = useAuthStore()
  const { openRecordForm } = useUIStore()
  
  const [viewMode, setViewMode] = useState<ViewMode>('simple')
  const [activeTab, setActiveTab] = useState<FinanceTab>('overview')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [showAddTransaction, setShowAddTransaction] = useState(false)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  
  const itemsPerPage = 10

  // ========== Compute Transactions ==========
  const transactions: TransactionItem[] = useMemo(() => {
    return records
      .filter(r => r.category === 'finance' || r.amount)
      .map(r => ({
        id: r.id,
        date: r.startDate || r.createdAt,
        description: r.title,
        amount: r.amount || 0,
        type: r.financeType as 'income' | 'expense' | 'transfer' || 'expense',
        category: r.description || 'other',
        account: r.bankName || 'เงินสด',
        createdBy: r.createdBy || user?.name || 'ไม่ระบุ',
        notes: r.content,
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [records, user])

  // ========== Compute Account Groups ==========
  const accountGroups: AccountGroup[] = useMemo(() => {
    const groups: { [key: string]: AccountGroup } = {
      income: { id: 'income', name: 'รายรับ', icon: <TrendingUp size={20} />, color: '#10b981', total: 0, count: 0 },
      expense: { id: 'expense', name: 'ค่าใช้จ่าย', icon: <TrendingDown size={20} />, color: '#ef4444', total: 0, count: 0 },
      savings: { id: 'savings', name: 'เงินออม', icon: <Target size={20} />, color: '#3b82f6', total: 0, count: 0 },
      transfer: { id: 'transfer', name: 'โอนเงิน', icon: <ArrowRightLeft size={20} />, color: '#8b5cf6', total: 0, count: 0 },
    }
    
    transactions.forEach(t => {
      if (t.type === 'income') {
        groups.income.total += t.amount
        groups.income.count++
      } else if (t.type === 'expense') {
        groups.expense.total += t.amount
        groups.expense.count++
      } else if (t.type === 'transfer') {
        groups.transfer.total += t.amount
        groups.transfer.count++
      }
    })
    
    return Object.values(groups)
  }, [transactions])

  // ========== Filter Transactions ==========
  const filteredTransactions = useMemo(() => {
    let result = transactions
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(t => 
        t.description.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query) ||
        t.account.toLowerCase().includes(query)
      )
    }
    
    // Tab filter
    if (activeTab === 'income') {
      result = result.filter(t => t.type === 'income')
    } else if (activeTab === 'expenses') {
      result = result.filter(t => t.type === 'expense')
    } else if (activeTab === 'savings') {
      result = result.filter(t => t.type === 'transfer' && t.category.includes('ออม'))
    } else if (activeTab === 'goals') {
      result = result.filter(t => t.type === 'transfer' && (t.category.includes('เป้าหมาย') || t.category.includes('ทริป')))
    }
    
    // Category filter
    if (selectedCategory) {
      result = result.filter(t => t.category === selectedCategory)
    }
    
    return result
  }, [transactions, searchQuery, activeTab, selectedCategory])

  // ========== Pagination ==========
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage)
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  // ========== Summary Stats ==========
  const summaryStats = useMemo(() => {
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
    const balance = totalIncome - totalExpense
    
    return { totalIncome, totalExpense, balance }
  }, [transactions])

  // ========== Render ==========
  return (
    <div className="h-full flex flex-col bg-surface-900">
      {/* Header */}
      <div className="p-4 border-b border-surface-700">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            💰 เลขาการเงิน
          </h1>
          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex bg-surface-800 rounded-xl p-1 border border-surface-700">
              <button
                onClick={() => setViewMode('simple')}
                className={`px-3 py-1.5 rounded-lg text-xs transition-all ${
                  viewMode === 'simple'
                    ? 'bg-primary-600/30 text-primary-400'
                    : 'text-surface-400 hover:text-white'
                }`}
              >
                📱 ง่าย
              </button>
              <button
                onClick={() => setViewMode('detailed')}
                className={`px-3 py-1.5 rounded-lg text-xs transition-all ${
                  viewMode === 'detailed'
                    ? 'bg-primary-600/30 text-primary-400'
                    : 'text-surface-400 hover:text-white'
                }`}
              >
                🖥️ ละเอียด
              </button>
            </div>
            <button
              onClick={() => setShowAddTransaction(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm transition-colors"
            >
              <Plus size={16} />
              เพิ่มรายการ
            </button>
          </div>
        </div>
        
        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-surface-800 rounded-xl p-3 border border-surface-700">
            <div className="text-xs text-surface-400 mb-1">📈 รายรับ</div>
            <div className="text-lg font-bold text-green-400">
              ฿{summaryStats.totalIncome.toLocaleString()}
            </div>
          </div>
          <div className="bg-surface-800 rounded-xl p-3 border border-surface-700">
            <div className="text-xs text-surface-400 mb-1">📉 ค่าใช้จ่าย</div>
            <div className="text-lg font-bold text-red-400">
              ฿{summaryStats.totalExpense.toLocaleString()}
            </div>
          </div>
          <div className="bg-surface-800 rounded-xl p-3 border border-surface-700">
            <div className="text-xs text-surface-400 mb-1">💰 คงเหลือ</div>
            <div className={`text-lg font-bold ${summaryStats.balance >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
              ฿{summaryStats.balance.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {[
            { id: 'overview' as FinanceTab, label: '📊 ทั้งหมด', color: 'surface' },
            { id: 'income' as FinanceTab, label: '📈 รายรับ', color: 'green' },
            { id: 'expenses' as FinanceTab, label: '📉 ค่าใช้จ่าย', color: 'red' },
            { id: 'savings' as FinanceTab, label: '🏦 เงินออม', color: 'blue' },
            { id: 'goals' as FinanceTab, label: '🎯 เป้าหมาย', color: 'purple' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setCurrentPage(1) }}
              className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm transition-all ${
                activeTab === tab.id
                  ? 'bg-primary-600/30 text-primary-400 border border-primary-500/50'
                  : 'bg-surface-800 text-surface-400 border border-surface-700 hover:bg-surface-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      {viewMode === 'detailed' ? (
        /* Detailed View - TransactionTable */
        <div className="flex-1 p-4 overflow-hidden">
          <TransactionTable
            records={records.filter(r => r.category === 'finance' || r.amount !== undefined)}
            onRecordClick={(record) => openRecordForm('finance', record.id)}
          />
        </div>
      ) : (
        /* Simple View - Original Layout */
        <>
          {/* Search & Filter */}
          <div className="p-4 border-b border-surface-700">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
                <input
                  type="text"
                  placeholder="ค้นหารายการ..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1) }}
                  className="w-full pl-10 pr-4 py-2 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
                />
              </div>
              <select
                value={selectedCategory || ''}
                onChange={(e) => { setSelectedCategory(e.target.value || null); setCurrentPage(1) }}
                className="px-3 py-2 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
              >
                <option value="">ทุกหมวด</option>
                {EXPENSE_CATEGORIES.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.icon} {cat.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Transaction List */}
          <div className="flex-1 overflow-y-auto p-4">
            {paginatedTransactions.length === 0 ? (
              <div className="text-center py-12">
                <Wallet size={48} className="mx-auto text-surface-600 mb-4" />
                <p className="text-surface-400">ยังไม่มีรายการธุรกรรม</p>
                <p className="text-sm text-surface-500 mt-2">กดปุ่ม "เพิ่มรายการ" เพื่อบันทึกรายการแรก</p>
              </div>
            ) : (
              <div className="space-y-2">
                {paginatedTransactions.map(tx => (
                  <TransactionCard key={tx.id} transaction={tx} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t border-surface-700">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg bg-surface-800 text-surface-400 hover:bg-surface-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm text-surface-400">
                  หน้า {currentPage} / {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg bg-surface-800 text-surface-400 hover:bg-surface-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Add Transaction Modal */}
      {showAddTransaction && (
        <AddTransactionModal
          onClose={() => setShowAddTransaction(false)}
          selectedDate={selectedDate}
        />
      )}
    </div>
  )
}

// ========== Transaction Card Component ==========
function TransactionCard({ transaction }: { transaction: TransactionItem }) {
  const category = transaction.type === 'income' 
    ? INCOME_CATEGORIES.find(c => c.id === transaction.category)
    : EXPENSE_CATEGORIES.find(c => c.id === transaction.category)
  
  const typeColor = transaction.type === 'income' ? 'text-green-400' : 
                    transaction.type === 'expense' ? 'text-red-400' : 'text-blue-400'
  
  return (
    <div className="bg-surface-800 rounded-xl p-4 border border-surface-700 hover:border-surface-600 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: `${category?.color || '#64748b'}20` }}
          >
            {category?.icon || <Wallet size={16} style={{ color: category?.color || '#64748b' }} />}
          </div>
          <div>
            <div className="text-white font-medium">{transaction.description}</div>
            <div className="text-xs text-surface-400 flex items-center gap-2">
              <Calendar size={12} />
              {new Date(transaction.date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}
              <span>•</span>
              <span>{transaction.account}</span>
            </div>
          </div>
        </div>
        <div className={`font-bold ${typeColor}`}>
          {transaction.type === 'income' ? '+' : '-'}฿{transaction.amount.toLocaleString()}
        </div>
      </div>
      {transaction.notes && (
        <div className="mt-2 text-xs text-surface-400 pl-13">
          📝 {transaction.notes}
        </div>
      )}
    </div>
  )
}

// ========== Add Transaction Modal ==========
function AddTransactionModal({ onClose, selectedDate }: { onClose: () => void; selectedDate: string }) {
  const { addRecord } = useRecordStore()
  const { user } = useAuthStore()
  
  const [formData, setFormData] = useState({
    type: 'expense' as 'income' | 'expense' | 'transfer',
    amount: '',
    description: '',
    category: 'other',
    account: 'เงินสด',
    date: selectedDate,
    notes: '',
  })

  const categories = formData.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  const handleSubmit = async () => {
    if (!formData.amount || !formData.description) return
    
    const amount = parseFloat(formData.amount)
    if (isNaN(amount) || amount <= 0) return

    await addRecord({
      title: formData.description,
      description: formData.category,
      category: 'finance',
      recordType: 'finance',
      recordSubType: formData.type as any,
      amount,
      financeType: formData.type as FinanceType,
      bankName: formData.account,
      startDate: formData.date,
      createdBy: user?.name || 'ไม่ระบุ',
      content: formData.notes,
    })
    
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-surface-800 rounded-2xl w-full max-w-md border border-surface-700">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-surface-700">
          <h2 className="text-lg font-bold text-white">เพิ่มรายการ</h2>
          <button onClick={onClose} className="text-surface-400 hover:text-white">✕</button>
        </div>

        {/* Form */}
        <div className="p-4 space-y-4">
          {/* Transaction Type */}
          <div>
            <label className="text-xs text-surface-400 mb-2 block">ประเภท</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'income', label: '📈 รายรับ', color: 'green' },
                { value: 'expense', label: '📉 ค่าใช้จ่าย', color: 'red' },
                { value: 'transfer', label: '🔄 โอนเงิน', color: 'blue' },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setFormData({ ...formData, type: opt.value as any, category: 'other' })}
                  className={`py-2 rounded-xl text-sm transition-all ${
                    formData.type === opt.value
                      ? 'bg-primary-600/30 text-primary-400 border border-primary-500/50'
                      : 'bg-surface-700 text-surface-400 border border-surface-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="text-xs text-surface-400 mb-1 block">จำนวนเงิน</label>
            <input
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="w-full px-4 py-3 bg-surface-700 border border-surface-600 rounded-xl text-white text-lg font-bold focus:outline-none focus:border-primary-500"
              placeholder="0"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-surface-400 mb-1 block">รายละเอียด</label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 bg-surface-700 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
              placeholder="เช่น ค่าอาหาร, เงินเดือน"
            />
          </div>

          {/* Category */}
          <div>
            <label className="text-xs text-surface-400 mb-2 block">หมวดหมู่</label>
            <div className="grid grid-cols-5 gap-2">
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setFormData({ ...formData, category: cat.id })}
                  className={`p-2 rounded-xl text-xs flex flex-col items-center gap-1 transition-all ${
                    formData.category === cat.id
                      ? 'bg-primary-600/30 text-primary-400 border border-primary-500/50'
                      : 'bg-surface-700 text-surface-400 border border-surface-600'
                  }`}
                >
                  {cat.icon}
                  <span className="truncate w-full text-center">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Account */}
          <div>
            <label className="text-xs text-surface-400 mb-1 block">บัญชี/แหล่งเงิน</label>
            <select
              value={formData.account}
              onChange={(e) => setFormData({ ...formData, account: e.target.value })}
              className="w-full px-4 py-2 bg-surface-700 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
            >
              <option value="เงินสด">💵 เงินสด</option>
              <option value="ธนาคารกสิกร">🏦 ธนาคารกสิกรไทย</option>
              <option value="ธนาคารไทยพาณิชย์">🏦 ธนาคารไทยพาณิชย์</option>
              <option value="ธนาคารกรุงเทพ">🏦 ธนาคารกรุงเทพ</option>
              <option value="บัตรเครดิต">💳 บัตรเครดิต</option>
              <option value="TrueMoney">📱 TrueMoney</option>
              <option value="LINE Pay">📱 LINE Pay</option>
            </select>
          </div>

          {/* Date */}
          <div>
            <label className="text-xs text-surface-400 mb-1 block">วันที่</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-4 py-2 bg-surface-700 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs text-surface-400 mb-1 block">หมายเหตุ (ถ้ามี)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-2 bg-surface-700 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500 resize-none"
              rows={2}
              placeholder="รายละเอียดเพิ่มเติม..."
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-surface-700 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-surface-700 hover:bg-surface-600 text-white rounded-xl text-sm transition-colors"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm transition-colors font-medium"
          >
            บันทึกรายการ
          </button>
        </div>
      </div>
    </div>
  )
}

export default FinancePage
