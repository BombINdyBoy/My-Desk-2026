import React, { useState, useMemo } from 'react'
import {
  Plus, Banknote, CreditCard, Wallet, Building2, ArrowUpCircle, ArrowDownCircle,
  ArrowRightLeft, Trash2, Edit3, ChevronRight, ChevronDown, Search,
  TrendingUp, TrendingDown, PieChart as PieChartIcon, BarChart3, Clock,
  User, Calendar, Eye, EyeOff, X
  , Copy, ExternalLink, QrCode
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import { usePersonalAccountStore } from '../core/store/personalAccountStore'
import { useAuthStore } from '../core/store/authStore'
import { PersonalAccount, SubAccount, Transaction, FamilyMember, AccountMember, AccountRole, AccountCategory, SubAccountType, CATEGORY_LABELS, SUB_TYPE_LABELS, USAGE_LABELS, ROLE_LABELS, CURRENCIES, CRYPTOS } from '../core/types/personalAccount'
import { THAI_BANKS, getBankById } from '../core/data/thaiBanks'
import { AccountQrModal } from '../components/finance/AccountQrModal'

// Colors for charts
const COLORS = ['#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981', '#f97316']

// Format currency
const formatCurrency = (amount: number) => new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB', minimumFractionDigits: 0 }).format(amount)

// Format date
const formatDate = (dateStr: string) => {
  const d = new Date(dateStr)
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })
}

// Format time
const formatTime = (dateStr: string) => {
  const d = new Date(dateStr)
  return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
}

// Sub-account type icons
const subAccountIcons: Record<string, React.ReactNode> = {
  bank: <Building2 size={14} />,
  credit_card: <CreditCard size={14} />,
  cash: <Banknote size={14} />,
  e_wallet: <Wallet size={14} />,
}

const subAccountLabels: Record<string, string> = {
  bank: 'บัญชีธนาคาร',
  credit_card: 'บัตรเครดิต',
  cash: 'เงินสด',
  e_wallet: 'กระเป๋าเงินออนไลน์',
}

export function PersonalAccountsPage() {
  const { accounts, subAccounts, transactions, addAccount, updateAccount, deleteAccount, addSubAccount, updateSubAccount, deleteSubAccount, addTransaction } = usePersonalAccountStore()
  const { user } = useAuthStore()

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(accounts[0]?.id || null)
  const [expandedSubAccounts, setExpandedSubAccounts] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')

  // Modals
  const [showAccountModal, setShowAccountModal] = useState(false)
  const [editingAccount, setEditingAccount] = useState<PersonalAccount | null>(null)
  const [showSubAccountModal, setShowSubAccountModal] = useState(false)
  const [editingSubAccount, setEditingSubAccount] = useState<SubAccount | null>(null)
  const [showTransactionModal, setShowTransactionModal] = useState(false)
  const [selectedSubAccountId, setSelectedSubAccountId] = useState<string | null>(null)
  const [showTransferModal, setShowTransferModal] = useState(false)
  const [showMemberModal, setShowMemberModal] = useState(false)
  const [showPermissionModal, setShowPermissionModal] = useState(false)
  const [selectedSubForPerms, setSelectedSubForPerms] = useState<SubAccount | null>(null)
  const [qrAccount, setQrAccount] = useState<SubAccount | null>(null)

  // Form states
  const [accountForm, setAccountForm] = useState({ name: '', category: 'personal' as AccountCategory, ownerId: user?.id || '', color: '#8b5cf6', members: [] as FamilyMember[], targetAmount: 0, startDate: '', endDate: '', goalDescription: '' })
  const [subAccountForm, setSubAccountForm] = useState({ name: '', type: 'bank' as SubAccountType, bankId: '', bankName: '', onlineUrl: '', remark: '', accountName: '', accountNumber: '', creditLimit: 0, color: '#8b5cf6', accountUsage: 'personal' as SubAccount['accountUsage'], accountPurpose: '', members: [] as AccountMember[], currency: 'USD', exchangeRate: 0, cryptoSymbol: 'BTC', walletAddress: '', interestRate: 0 })
  const [memberForm, setMemberForm] = useState({ name: '', relationship: '', color: '#8b5cf6' })
  const [transactionForm, setTransactionForm] = useState({ type: 'income' as Transaction['type'], amount: 0, description: '', category: '', subAccountId: '' })
  const [transferForm, setTransferForm] = useState({ fromSubAccountId: '', toSubAccountId: '', amount: 0, description: '' })

  const selectedAccount = accounts.find(a => a.id === selectedAccountId)
  const accountSubAccounts = subAccounts.filter(s => s.personalAccountId === selectedAccountId)
  const accountTransactions = transactions.filter(t => t.personalAccountId === selectedAccountId)

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    let result = accountTransactions
    if (searchQuery) {
      result = result.filter(t => t.description.toLowerCase().includes(searchQuery.toLowerCase()) || t.category?.toLowerCase().includes(searchQuery.toLowerCase()))
    }
    return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [accountTransactions, searchQuery])

  // Summary stats
  const stats = useMemo(() => {
    const totalBalance = accountSubAccounts.reduce((sum, s) => sum + s.balance, 0)
    const totalBank = accountSubAccounts.filter(s => s.type === 'bank').reduce((sum, s) => sum + s.balance, 0)
    const totalCash = accountSubAccounts.filter(s => s.type === 'cash').reduce((sum, s) => sum + s.balance, 0)
    const totalCredit = accountSubAccounts.filter(s => s.type === 'credit_card').reduce((sum, s) => sum + s.balance, 0)
    const totalEWallet = accountSubAccounts.filter(s => s.type === 'e_wallet').reduce((sum, s) => sum + s.balance, 0)

    const today = new Date()
    const thisMonth = today.getMonth()
    const thisYear = today.getFullYear()
    const monthlyTx = accountTransactions.filter(t => {
      const d = new Date(t.date)
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear
    })
    const monthlyIncome = monthlyTx.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
    const monthlyExpense = monthlyTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)

    return { totalBalance, totalBank, totalCash, totalCredit, totalEWallet, monthlyIncome, monthlyExpense }
  }, [accountSubAccounts, accountTransactions])

  // Chart data: daily transactions
  const lineChartData = useMemo(() => {
    const txByDate: Record<string, { income: number; expense: number }> = {}
    accountTransactions.forEach(t => {
      const dateKey = t.date.split('T')[0]
      if (!txByDate[dateKey]) txByDate[dateKey] = { income: 0, expense: 0 }
      if (t.type === 'income') txByDate[dateKey].income += t.amount
      else if (t.type === 'expense') txByDate[dateKey].expense += t.amount
    })
    return Object.entries(txByDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30)
      .map(([date, data]) => ({
        date: formatDate(date),
        รายรับ: data.income,
        รายจ่าย: data.expense,
      }))
  }, [accountTransactions])

  // Pie chart: income/expense by user
  const pieChartData = useMemo(() => {
    const userStats: Record<string, number> = {}
    accountTransactions.forEach(t => {
      if (!userStats[t.createdBy]) userStats[t.createdBy] = 0
      userStats[t.createdBy] += t.amount
    })
    return Object.entries(userStats).map(([name, value]) => ({ name, value }))
  }, [accountTransactions])

  // Handlers
  const handleAddAccount = async () => {
    if (!accountForm.name.trim()) return
    const account = await addAccount({
      name: accountForm.name,
      category: accountForm.category,
      ownerId: accountForm.ownerId || user?.id || 'offline',
      color: accountForm.color,
      members: accountForm.members,
      targetAmount: accountForm.category === 'goal' ? accountForm.targetAmount : undefined,
      startDate: accountForm.category === 'goal' ? accountForm.startDate : undefined,
      endDate: accountForm.category === 'goal' ? accountForm.endDate : undefined,
      goalDescription: accountForm.category === 'goal' ? accountForm.goalDescription : undefined,
    })
    setSelectedAccountId(account.id)
    setShowAccountModal(false)
    setAccountForm({ name: '', category: 'personal', ownerId: user?.id || '', color: '#8b5cf6', members: [], targetAmount: 0, startDate: '', endDate: '', goalDescription: '' })
  }

  const handleAddSubAccount = async () => {
    if (!subAccountForm.name.trim() || !selectedAccountId) return
    const data = {
      personalAccountId: selectedAccountId,
      name: subAccountForm.name,
      type: subAccountForm.type,
      bankId: subAccountForm.bankId || undefined,
      bankName: subAccountForm.bankName || undefined,
      onlineUrl: subAccountForm.onlineUrl || undefined,
      remark: subAccountForm.remark || undefined,
      accountName: subAccountForm.accountName || undefined,
      accountNumber: subAccountForm.accountNumber || undefined,
      creditLimit: subAccountForm.creditLimit || undefined,
      color: subAccountForm.color,
      accountUsage: subAccountForm.accountUsage,
      accountPurpose: subAccountForm.accountPurpose || undefined,
      members: subAccountForm.members,
      isActive: true,
      currency: subAccountForm.type === 'foreign_currency' ? subAccountForm.currency : undefined,
      exchangeRate: subAccountForm.type === 'foreign_currency' ? subAccountForm.exchangeRate || undefined : undefined,
      cryptoSymbol: subAccountForm.type === 'crypto' ? subAccountForm.cryptoSymbol : undefined,
      walletAddress: subAccountForm.type === 'crypto' ? subAccountForm.walletAddress || undefined : undefined,
      interestRate: subAccountForm.type === 'bank' ? subAccountForm.interestRate || undefined : undefined,
    }
    if (editingSubAccount) await updateSubAccount(editingSubAccount.id, data)
    else await addSubAccount(data)
    setShowSubAccountModal(false)
    setEditingSubAccount(null)
    setSubAccountForm({ name: '', type: 'bank', bankId: '', bankName: '', onlineUrl: '', remark: '', accountName: '', accountNumber: '', creditLimit: 0, color: '#8b5cf6', accountUsage: 'personal', accountPurpose: '', members: [], currency: 'USD', exchangeRate: 0, cryptoSymbol: 'BTC', walletAddress: '', interestRate: 0 })
  }

  const handleAddTransaction = async () => {
    if (transactionForm.amount <= 0 || !selectedAccountId) return
    await addTransaction({
      personalAccountId: selectedAccountId,
      subAccountId: transactionForm.subAccountId || undefined,
      type: transactionForm.type,
      amount: transactionForm.amount,
      description: transactionForm.description,
      category: transactionForm.category,
      date: new Date().toISOString(),
      createdBy: user?.name || 'offline',
    })
    setShowTransactionModal(false)
    setTransactionForm({ type: 'income', amount: 0, description: '', category: '', subAccountId: '' })
  }

  const handleTransfer = async () => {
    if (transferForm.amount <= 0 || !selectedAccountId) return
    // Outgoing
    await addTransaction({
      personalAccountId: selectedAccountId,
      subAccountId: transferForm.fromSubAccountId,
      type: 'expense',
      amount: transferForm.amount,
      description: `โอน: ${transferForm.description || 'โอนเงิน'}`,
      category: 'transfer',
      date: new Date().toISOString(),
      createdBy: user?.name || 'offline',
    })
    // Incoming
    await addTransaction({
      personalAccountId: selectedAccountId,
      subAccountId: transferForm.toSubAccountId,
      type: 'income',
      amount: transferForm.amount,
      description: `รับโอน: ${transferForm.description || 'โอนเงิน'}`,
      category: 'transfer',
      date: new Date().toISOString(),
      createdBy: user?.name || 'offline',
    })
    setShowTransferModal(false)
    setTransferForm({ fromSubAccountId: '', toSubAccountId: '', amount: 0, description: '' })
  }

  const handleDeleteAccount = async (id: string) => {
    if (window.confirm('ต้องการลบบัญชีนี้ทั้งหมดใช่หรือไม่?')) {
      await deleteAccount(id)
      if (selectedAccountId === id) setSelectedAccountId(accounts[0]?.id || null)
    }
  }

  // Empty state
  const isEmpty = accounts.length === 0

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-4 gap-4">
      {isEmpty ? (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary-500/20 to-secondary-500/20 flex items-center justify-center">
              <Wallet size={32} className="text-primary-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">ยังไม่มีบัญชีส่วนตัว</h2>
            <p className="text-surface-400 text-sm mb-6">สร้างบัญชีส่วนตัวเพื่อจัดการรายรับ-รายจ่ายของคุณ</p>
            <button
              onClick={() => setShowAccountModal(true)}
              className="px-6 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium transition-all"
            >
              สร้างบัญชีแรก
            </button>
          </div>
        </div>
      ) : (
      <>
      {/* Top: Account Overview Card */}
      <div className="shrink-0 bg-surface-900/80 backdrop-blur-sm rounded-2xl border border-surface-700/50 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg" style={{ backgroundColor: selectedAccount?.color || '#8b5cf6' }}>
              {selectedAccount?.name.charAt(0) || 'A'}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">{selectedAccount?.name || 'ไม่มีชื่อ'}</h2>
              <div className="flex items-center gap-2 text-xs text-surface-400">
                <span>{CATEGORY_LABELS[selectedAccount?.category || 'personal'].icon} {CATEGORY_LABELS[selectedAccount?.category || 'personal'].label}</span>
                <span>•</span>
                <span>{accountSubAccounts.length} บัญชีย่อย</span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { if (selectedAccount) { setEditingAccount(selectedAccount); setShowAccountModal(true) } }} className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-all" title="แก้ไข">
              <Edit3 size={14} />
            </button>
            <button onClick={() => selectedAccountId && handleDeleteAccount(selectedAccountId)} className="p-2 rounded-lg hover:bg-danger/10 text-surface-400 hover:text-danger transition-all" title="ลบ">
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Family Members */}
        {selectedAccount && (
          <div className="flex items-center gap-2 mb-4">
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-surface-400">สมาชิก:</span>
              <div className="flex -space-x-1.5">
                {(selectedAccount.members || []).map(member => (
                  <div key={member.id} className="w-6 h-6 rounded-full text-[9px] flex items-center justify-center text-white border-2 border-surface-900" style={{ backgroundColor: member.color }} title={member.name}>
                    {member.name.charAt(0)}
                  </div>
                ))}
                {(selectedAccount.members || []).length === 0 && (
                  <span className="text-[10px] text-surface-500">ยังไม่มีสมาชิก</span>
                )}
              </div>
            </div>
            <button onClick={() => setShowMemberModal(true)} className="text-[10px] text-primary-400 hover:text-primary-300 transition-colors flex items-center gap-0.5">
              <Plus size={10} /> จัดการ
            </button>
          </div>
        )}

        {/* Balance cards */}
        <div className="grid grid-cols-4 gap-3">
          <div className="bg-surface-800/60 rounded-xl p-3">
            <div className="text-[10px] text-surface-400 mb-1">ยอดรวม</div>
            <div className="text-lg font-bold text-white">{formatCurrency(stats.totalBalance)}</div>
          </div>
          <div className="bg-surface-800/60 rounded-xl p-3">
            <div className="text-[10px] text-surface-400 mb-1">🏦 ธนาคาร</div>
            <div className="text-lg font-bold text-blue-400">{formatCurrency(stats.totalBank)}</div>
          </div>
          <div className="bg-surface-800/60 rounded-xl p-3">
            <div className="text-[10px] text-surface-400 mb-1">💵 เงินสด</div>
            <div className="text-lg font-bold text-green-400">{formatCurrency(stats.totalCash)}</div>
          </div>
          <div className="bg-surface-800/60 rounded-xl p-3">
            <div className="text-[10px] text-surface-400 mb-1">💳 บัตรเครดิต</div>
            <div className="text-lg font-bold text-amber-400">{formatCurrency(stats.totalCredit)}</div>
          </div>
        </div>

        {/* Monthly summary */}
        <div className="flex gap-4 mt-3">
          <div className="flex items-center gap-2 text-sm">
            <ArrowUpCircle size={14} className="text-green-400" />
            <span className="text-surface-400">รายรับเดือนนี้:</span>
            <span className="font-medium text-green-400">{formatCurrency(stats.monthlyIncome)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <ArrowDownCircle size={14} className="text-red-400" />
            <span className="text-surface-400">รายจ่ายเดือนนี้:</span>
            <span className="font-medium text-red-400">{formatCurrency(stats.monthlyExpense)}</span>
          </div>
        </div>
      </div>

      {/* Middle: Charts */}
      {lineChartData.length > 0 && (
        <div className="shrink-0 grid grid-cols-3 gap-4">
          {/* Line chart */}
          <div className="col-span-2 bg-surface-900/80 backdrop-blur-sm rounded-2xl border border-surface-700/50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 size={14} className="text-primary-400" />
              <span className="text-xs font-medium text-surface-300">รายรับ/รายจ่าย 30 วันล่าสุด</span>
            </div>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={lineChartData}>
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} width={60} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                <Tooltip contentStyle={{ backgroundColor: '#1e1b4b', border: '1px solid #312e81', borderRadius: 8, fontSize: 11 }} labelStyle={{ color: '#e2e8f0' }} formatter={(value: any) => formatCurrency(Number(value))} />
                <Line type="monotone" dataKey="รายรับ" stroke="#10b981" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="รายจ่าย" stroke="#f43f5e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Pie chart */}
          <div className="bg-surface-900/80 backdrop-blur-sm rounded-2xl border border-surface-700/50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <PieChartIcon size={14} className="text-secondary-400" />
              <span className="text-xs font-medium text-surface-300">สัดส่วนผู้ใช้</span>
            </div>
            {pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieChartData} cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={5} dataKey="value">
                    {pieChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => formatCurrency(Number(value))} contentStyle={{ backgroundColor: '#1e1b4b', border: '1px solid #312e81', borderRadius: 8, fontSize: 11 }} />
                  <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[160px] text-surface-500 text-xs">ไม่มีข้อมูล</div>
            )}
          </div>
        </div>
      )}

      {/* Bottom: Transactions (left) + Sub-accounts (right) */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* Left: Transactions */}
        <div className="flex-1 flex flex-col bg-surface-900/80 backdrop-blur-sm rounded-2xl border border-surface-700/50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-surface-700/50">
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-primary-400" />
              <span className="text-sm font-medium text-white">รายการธุรกรรม</span>
              <span className="text-[10px] text-surface-400 bg-surface-800 px-1.5 py-0.5 rounded-full">{filteredTransactions.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-surface-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหา..."
                  className="pl-7 pr-2 py-1 text-xs bg-surface-800 border border-surface-600 rounded-lg text-white placeholder-surface-500 focus:outline-none focus:border-primary-500 w-32"
                />
              </div>
              <button
                onClick={() => setShowTransactionModal(true)}
                className="px-2.5 py-1 text-[10px] bg-primary-600 hover:bg-primary-500 text-white rounded-lg transition-all flex items-center gap-1"
              >
                <Plus size={10} /> เพิ่มรายการ
              </button>
              <button
                onClick={() => setShowTransferModal(true)}
                className="px-2.5 py-1 text-[10px] bg-secondary-600 hover:bg-secondary-500 text-white rounded-lg transition-all flex items-center gap-1"
              >
                <ArrowRightLeft size={10} /> โอนเงิน
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {filteredTransactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-surface-500">
                <Wallet size={24} className="mb-2 opacity-50" />
                <span className="text-xs">ยังไม่มีธุรกรรม</span>
              </div>
            ) : (
              filteredTransactions.map((tx) => {
                const subAcc = tx.subAccountId ? accountSubAccounts.find(s => s.id === tx.subAccountId) : null
                const bankInfo = subAcc?.bankId ? getBankById(subAcc.bankId) : null
                return (
                <div key={tx.id} className="flex items-center gap-3 px-3 py-2.5 bg-surface-800/40 hover:bg-surface-800/80 rounded-xl transition-all group">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-sm">
                    {bankInfo ? bankInfo.emoji : (
                      tx.type === 'income' ? <ArrowUpCircle size={14} className="text-green-400" /> :
                      tx.type === 'expense' ? <ArrowDownCircle size={14} className="text-red-400" /> :
                      <ArrowRightLeft size={14} className="text-blue-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-white truncate">{tx.description || (tx.type === 'income' ? 'รายรับ' : tx.type === 'expense' ? 'รายจ่าย' : 'โอนเงิน')}</div>
                    <div className="flex items-center gap-2 text-[10px] text-surface-400">
                      <Calendar size={9} />
                      <span>{formatDate(tx.date)}</span>
                      <Clock size={9} />
                      <span>{formatTime(tx.date)}</span>
                      {subAcc && <><span>•</span><span>{bankInfo ? bankInfo.emoji : ''} {subAcc.name}</span></>}
                      <User size={9} />
                      <span style={{ color: tx.createdBy === 'ธนวัฒน์' ? '#8b5cf6' : '#ec4899' }}>{tx.createdBy}</span>
                    </div>
                  </div>
                  <div className={`text-sm font-bold ${tx.type === 'income' ? 'text-green-400' : tx.type === 'expense' ? 'text-red-400' : 'text-blue-400'}`}>
                    {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}{formatCurrency(tx.amount)}
                  </div>
                </div>
              )
            })
            )}
          </div>
        </div>

        {/* Right: Sub-accounts */}
        <div className="w-64 flex flex-col bg-surface-900/80 backdrop-blur-sm rounded-2xl border border-surface-700/50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-surface-700/50">
            <span className="text-sm font-medium text-white">บัญชีย่อย</span>
            <button
              onClick={() => setShowSubAccountModal(true)}
              className="px-2 py-1 text-[10px] bg-primary-600 hover:bg-primary-500 text-white rounded-lg transition-all flex items-center gap-1"
            >
              <Plus size={10} /> เพิ่ม
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {accountSubAccounts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-surface-500">
                <Building2 size={20} className="mb-2 opacity-50" />
                <span className="text-[10px]">ยังไม่มีบัญชีย่อย</span>
              </div>
            ) : (
              accountSubAccounts.map((sub) => (
                <div key={sub.id} className="bg-surface-800/60 rounded-xl p-3 border border-surface-700/30 hover:border-primary-500/30 transition-all">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-6 h-6 rounded-lg flex items-center justify-center text-sm">
                      {sub.bankId && getBankById(sub.bankId) ? getBankById(sub.bankId)!.emoji : subAccountIcons[sub.type]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-white truncate">{sub.name}</div>
                      <div className="flex items-center gap-1 text-[10px] text-surface-400">
                        <span>{sub.bankId && getBankById(sub.bankId) ? getBankById(sub.bankId)!.shortName : subAccountLabels[sub.type]}</span>
                        {sub.accountUsage && sub.accountUsage !== 'personal' && (
                          <span className="text-[8px] px-1 py-0.5 rounded-full bg-primary-600/20 text-primary-400">
                            {USAGE_LABELS[sub.accountUsage]?.icon} {USAGE_LABELS[sub.accountUsage]?.label}
                          </span>
                        )}
                      </div>
                    </div>
                    <button onClick={() => { setEditingSubAccount(sub); setSubAccountForm({ name: sub.name, type: sub.type, bankId: sub.bankId || '', bankName: sub.bankName || '', onlineUrl: sub.onlineUrl || '', remark: sub.remark || '', accountName: sub.accountName || '', accountNumber: sub.accountNumber || '', creditLimit: sub.creditLimit || 0, color: sub.color || '#8b5cf6', accountUsage: sub.accountUsage || 'personal', accountPurpose: sub.accountPurpose || '', members: sub.members || [], currency: sub.currency || 'USD', exchangeRate: sub.exchangeRate || 0, cryptoSymbol: sub.cryptoSymbol || 'BTC', walletAddress: sub.walletAddress || '', interestRate: sub.interestRate || 0 }); setShowSubAccountModal(true) }} className="p-1 rounded hover:bg-surface-700 text-surface-500 hover:text-white transition-all">
                      <Edit3 size={10} />
                    </button>
                    <button onClick={() => deleteSubAccount(sub.id)} className="p-1 rounded hover:bg-danger/10 text-surface-500 hover:text-danger transition-all">
                      <Trash2 size={10} />
                    </button>
                  </div>
                  {sub.bankName && <div className="text-[10px] text-surface-400 mb-1">🏦 {sub.bankName}</div>}
                  {sub.remark && <div className="text-[10px] text-surface-400 mb-1">📝 {sub.remark}</div>}
                  {sub.accountPurpose && <div className="text-[10px] text-surface-400 mb-1 italic">{sub.accountPurpose}</div>}
                  {sub.accountNumber && <div className="text-[10px] text-surface-400 mb-1">📋 {sub.accountNumber}</div>}
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-bold text-white">{formatCurrency(sub.balance)}</div>
                    <div className="flex items-center gap-1">
                      {sub.accountNumber && <button onClick={() => navigator.clipboard.writeText(sub.accountNumber || '')} className="p-1 rounded hover:bg-surface-700 text-surface-500 hover:text-white" title="คัดลอกเลขบัญชี"><Copy size={11} /></button>}
                      <button onClick={() => setQrAccount(sub)} className="p-1 rounded hover:bg-surface-700 text-surface-500 hover:text-white" title="สร้าง QR พร้อมจำนวนเงิน"><QrCode size={11} /></button>
                      {sub.onlineUrl && <button onClick={() => window.open(sub.onlineUrl, '_blank', 'noopener,noreferrer')} className="p-1 rounded hover:bg-surface-700 text-surface-500 hover:text-white" title="เปิดเว็บไซต์ธนาคาร"><ExternalLink size={11} /></button>}
                      {sub.members && sub.members.length > 0 && (
                      <button onClick={() => { setSelectedSubForPerms(sub); setShowPermissionModal(true) }} className="flex items-center gap-0.5">
                        <div className="flex -space-x-1">
                          {sub.members.slice(0, 3).map(m => {
                            const member = selectedAccount?.members?.find(am => am.id === m.memberId)
                            return member ? (
                              <div key={m.memberId} className="w-4 h-4 rounded-full text-[7px] flex items-center justify-center text-white border border-surface-800" style={{ backgroundColor: member.color }}>
                                {member.name.charAt(0)}
                              </div>
                            ) : null
                          })}
                        </div>
                        {sub.members.length > 3 && <span className="text-[8px] text-surface-500">+{sub.members.length - 3}</span>}
                      </button>
                      )}
                    </div>
                  </div>
                  {sub.type === 'credit_card' && sub.creditLimit && sub.creditLimit > 0 && (
                    <div className="mt-1">
                      <div className="flex justify-between text-[9px] text-surface-400 mb-0.5">
                        <span>ใช้ไป</span>
                        <span>{formatCurrency(sub.balance)} / {formatCurrency(sub.creditLimit)}</span>
                      </div>
                      <div className="w-full h-1 bg-surface-700 rounded-full">
                        <div className="h-full bg-amber-500 rounded-full" style={{ width: `${Math.min(100, (sub.balance / sub.creditLimit) * 100)}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Account Selector */}
      <div className="shrink-0 flex items-center gap-2 overflow-x-auto pb-1">
        {accounts.map((a) => (
          <button
            key={a.id}
            onClick={() => setSelectedAccountId(a.id)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition-all ${
              selectedAccountId === a.id
                ? 'bg-primary-600/30 text-primary-400 border border-primary-500/50'
                : 'bg-surface-800/60 text-surface-400 hover:bg-surface-700 border border-surface-700/30'
            }`}
          >
            <div className="w-4 h-4 rounded flex items-center justify-center text-white text-[8px] font-bold" style={{ backgroundColor: a.color || '#8b5cf6' }}>
              {a.name.charAt(0)}
            </div>
            {a.name}
          </button>
        ))}
        <button
          onClick={() => { setEditingAccount(null); setShowAccountModal(true) }}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs bg-surface-800/60 text-surface-400 hover:bg-surface-700 border border-dashed border-surface-600 transition-all"
        >
          <Plus size={12} /> สร้างใหม่
        </button>
      </div>
      </>
      )}

      {/* Create Account Modal */}
      {showAccountModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-900 border border-surface-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">{editingAccount ? 'แก้ไขบัญชี' : 'สร้างบัญชีใหม่'}</h3>
              <button onClick={() => { setShowAccountModal(false); setEditingAccount(null) }} className="p-1 rounded-lg hover:bg-surface-700 text-surface-400"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-surface-400 mb-1 block">ชื่อบัญชี</label>
                <input type="text" value={accountForm.name} onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="เช่น ธนวัฒน์ พ่วงทอง" />
              </div>
              <div>
                <label className="text-xs text-surface-400 mb-1 block">ประเภท</label>
                <div className="flex gap-2">
                  {[{ value: 'personal' as const, label: '👤 ส่วนตัว' }, { value: 'joint' as const, label: '👨‍👩‍👧 ครอบครัว' }].map(opt => (
                    <button key={opt.value} onClick={() => setAccountForm({ ...accountForm, category: opt.value })} className={`flex-1 py-2 rounded-xl text-xs transition-all ${accountForm.category === opt.value ? 'bg-primary-600/30 text-primary-400 border border-primary-500/50' : 'bg-surface-800 text-surface-400 border border-surface-600'}`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-surface-400 mb-1 block">สี</label>
                <div className="flex gap-2">
                  {['#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981', '#f97316'].map(c => (
                    <button key={c} onClick={() => setAccountForm({ ...accountForm, color: c })} className={`w-8 h-8 rounded-lg transition-all ${accountForm.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-900' : ''}`} style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <button onClick={handleAddAccount} className="w-full py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium transition-all">
                {editingAccount ? 'บันทึก' : 'สร้างบัญชี'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Sub-Account Modal */}
      {showSubAccountModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-900 border border-surface-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">{editingSubAccount ? 'แก้ไขบัญชีย่อย' : 'เพิ่มบัญชีย่อย'}</h3>
              <button onClick={() => { setShowSubAccountModal(false); setEditingSubAccount(null) }} className="p-1 rounded-lg hover:bg-surface-700 text-surface-400"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-surface-400 mb-1 block">ชื่อบัญชีย่อย</label>
                <input type="text" value={subAccountForm.name} onChange={(e) => setSubAccountForm({ ...subAccountForm, name: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="เช่น กสิกรไทย" />
              </div>
              <div>
                <label className="text-xs text-surface-400 mb-1 block">ประเภทบัญชีย่อย</label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(SUB_TYPE_LABELS) as SubAccountType[]).map(type => (
                    <button key={type} onClick={() => setSubAccountForm({ ...subAccountForm, type })} className={`py-2 rounded-xl text-[10px] transition-all flex flex-col items-center gap-0.5 ${subAccountForm.type === type ? 'bg-primary-600/30 text-primary-400 border border-primary-500/50' : 'bg-surface-800 text-surface-400 border border-surface-600'}`}>
                      <span className="text-base">{SUB_TYPE_LABELS[type].icon}</span>
                      <span>{SUB_TYPE_LABELS[type].label}</span>
                    </button>
                  ))}
                </div>
              </div>
              {/* Bank fields — only for bank and credit_card */}
              {subAccountForm.type !== 'cash' && (
                <>
                  <div>
                    <label className="text-xs text-surface-400 mb-1 block">ธนาคาร</label>
                    <select
                      value={subAccountForm.bankId || ''}
                      onChange={(e) => {
                        const bank = getBankById(e.target.value)
                        setSubAccountForm({
                          ...subAccountForm,
                          bankId: e.target.value,
                          bankName: bank?.name || '',
                          onlineUrl: bank?.onlineUrl || subAccountForm.onlineUrl,
                        })
                      }}
                      className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
                    >
                      <option value="">เลือกธนาคาร</option>
                      {THAI_BANKS.map(bank => (
                        <option key={bank.id} value={bank.id}>{bank.emoji} {bank.name}</option>
                      ))}
                      <option value="other">🏛️ สถาบันการเงินอื่นๆ</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-surface-400 mb-1 block">ชื่อบัญชี</label>
                      <input type="text" value={subAccountForm.accountName} onChange={(e) => setSubAccountForm({ ...subAccountForm, accountName: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="ชื่อบนบัญชี" />
                    </div>
                    <div>
                      <label className="text-xs text-surface-400 mb-1 block">เลขบัญชี</label>
                      <input type="text" value={subAccountForm.accountNumber} onChange={(e) => setSubAccountForm({ ...subAccountForm, accountNumber: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="xxx-x-xxxxx-x" />
                    </div>
                  </div>
                </>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-surface-400 mb-1 block">ชื่อสถาบันการเงิน/ธนาคาร</label>
                  <input type="text" value={subAccountForm.bankName} onChange={(e) => setSubAccountForm({ ...subAccountForm, bankName: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="กรณีเลือกอื่นๆ" />
                </div>
                <div>
                  <label className="text-xs text-surface-400 mb-1 block">URL ธนาคาร / แอป</label>
                  <input type="url" value={subAccountForm.onlineUrl} onChange={(e) => setSubAccountForm({ ...subAccountForm, onlineUrl: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="https://..." />
                </div>
              </div>
              <div>
                <label className="text-xs text-surface-400 mb-1 block">Remark / รายละเอียดเพิ่มเติม</label>
                <textarea value={subAccountForm.remark} onChange={(e) => setSubAccountForm({ ...subAccountForm, remark: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500 resize-none" rows={2} placeholder="เช่น บัญชีหลัก, ใช้รับเงินเดือน, สำรองฉุกเฉิน" />
              </div>
              {subAccountForm.type === 'credit_card' && (
                <div>
                  <label className="text-xs text-surface-400 mb-1 block">วงเงินเครดิต</label>
                  <input type="number" value={subAccountForm.creditLimit || ''} onChange={(e) => setSubAccountForm({ ...subAccountForm, creditLimit: Number(e.target.value) })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="0" />
                </div>
              )}

              {/* Foreign Currency Fields */}
              {subAccountForm.type === 'foreign_currency' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-surface-400 mb-1 block">สกุลเงิน</label>
                      <select value={subAccountForm.currency} onChange={(e) => setSubAccountForm({ ...subAccountForm, currency: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500">
                        {CURRENCIES.map(c => (
                          <option key={c.code} value={c.code}>{c.flag} {c.code} — {c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-surface-400 mb-1 block">อัตราแลกเปลี่ยน (ต่อ 1 THB)</label>
                      <input type="number" step="0.0001" value={subAccountForm.exchangeRate || ''} onChange={(e) => setSubAccountForm({ ...subAccountForm, exchangeRate: Number(e.target.value) })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="เช่น 0.028" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-surface-400 mb-1 block">Swift Code</label>
                    <input type="text" value={subAccountForm.bankId || ''} onChange={(e) => setSubAccountForm({ ...subAccountForm, bankId: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="เช่น SCBATHBK" />
                  </div>
                </>
              )}

              {/* Crypto Fields */}
              {subAccountForm.type === 'crypto' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-surface-400 mb-1 block">คริปโต</label>
                      <select value={subAccountForm.cryptoSymbol} onChange={(e) => setSubAccountForm({ ...subAccountForm, cryptoSymbol: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500">
                        {CRYPTOS.map(c => (
                          <option key={c.symbol} value={c.symbol}>{c.icon} {c.symbol} — {c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-surface-400 mb-1 block">Exchange Rate (ต่อ 1 THB)</label>
                      <input type="number" step="0.000001" value={subAccountForm.exchangeRate || ''} onChange={(e) => setSubAccountForm({ ...subAccountForm, exchangeRate: Number(e.target.value) })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="เช่น 0.000014" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-surface-400 mb-1 block">Wallet Address</label>
                    <input type="text" value={subAccountForm.walletAddress} onChange={(e) => setSubAccountForm({ ...subAccountForm, walletAddress: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="0x..." />
                  </div>
                </>
              )}

              {/* Shared Account Settings */}
              <div>
                <label className="text-xs text-surface-400 mb-1 block">รูปแบบการใช้งาน</label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.entries(USAGE_LABELS) as [string, { label: string; icon: string; description: string }][]).map(([key, info]) => (
                    <button key={key} onClick={() => setSubAccountForm({ ...subAccountForm, accountUsage: key as SubAccount['accountUsage'] })} className={`py-2 px-2 rounded-xl text-[10px] transition-all flex flex-col items-center gap-0.5 ${subAccountForm.accountUsage === key ? 'bg-primary-600/30 text-primary-400 border border-primary-500/50' : 'bg-surface-800 text-surface-400 border border-surface-600'}`}>
                      <span className="text-base">{info.icon}</span>
                      <span className="font-medium">{info.label}</span>
                      <span className="text-[9px] text-surface-500">{info.description}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Account Purpose */}
              {subAccountForm.accountUsage !== 'personal' && (
                <div>
                  <label className="text-xs text-surface-400 mb-1 block">วัตถุประสงค์</label>
                  <input type="text" value={subAccountForm.accountPurpose} onChange={(e) => setSubAccountForm({ ...subAccountForm, accountPurpose: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="เช่น เงินเก็บลูก, เงินหมุนเวียนรายวัน, บัตรเสริมลูก" />
                </div>
              )}

              {/* Shared Members */}
              {subAccountForm.accountUsage !== 'personal' && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs text-surface-400">ผู้ใช้งานร่วม</label>
                    <span className="text-[10px] text-surface-500">เลือกได้หลายคน</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {(selectedAccount?.members || []).map(member => {
                      const isSelected = subAccountForm.members.some(m => m.memberId === member.id)
                      return (
                        <button key={member.id} onClick={() => {
                          const newMembers = isSelected
                            ? subAccountForm.members.filter(m => m.memberId !== member.id)
                            : [...subAccountForm.members, { memberId: member.id, role: 'joint' as AccountRole, canSpend: true, canView: true, canTransfer: true }]
                          setSubAccountForm({ ...subAccountForm, members: newMembers })
                        }} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] transition-all ${isSelected ? 'bg-primary-600/30 text-primary-400 border border-primary-500/50' : 'bg-surface-700 text-surface-400 border border-surface-600'}`}>
                          <span className="text-sm">{member.name.charAt(0)}</span>
                          <span>{member.name}</span>
                          {isSelected && <span className="text-primary-400">✓</span>}
                        </button>
                      )
                    })}
                    {(selectedAccount?.members || []).length === 0 && (
                      <span className="text-[10px] text-surface-500">ยังไม่มีสมาชิก — เพิ่มในส่วน "จัดการครอบครัว" ก่อน</span>
                    )}
                  </div>
                </div>
              )}

              <button onClick={handleAddSubAccount} className="w-full py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium transition-all">
                {editingSubAccount ? 'บันทึก' : 'เพิ่มบัญชีย่อย'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Transaction Modal */}
      {showTransactionModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-900 border border-surface-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">เพิ่มรายการธุรกรรม</h3>
              <button onClick={() => setShowTransactionModal(false)} className="p-1 rounded-lg hover:bg-surface-700 text-surface-400"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-surface-400 mb-1 block">ประเภท</label>
                <div className="flex gap-2">
                  {[{ value: 'income' as const, label: '📈 รายรับ', color: 'green' }, { value: 'expense' as const, label: '📉 รายจ่าย', color: 'red' }].map(opt => (
                    <button key={opt.value} onClick={() => setTransactionForm({ ...transactionForm, type: opt.value })} className={`flex-1 py-2 rounded-xl text-xs transition-all ${transactionForm.type === opt.value ? `bg-${opt.color}-600/30 text-${opt.color}-400 border border-${opt.color}-500/50` : 'bg-surface-800 text-surface-400 border border-surface-600'}`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-surface-400 mb-1 block">จำนวนเงิน</label>
                <input type="number" value={transactionForm.amount || ''} onChange={(e) => setTransactionForm({ ...transactionForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="0" />
              </div>
              <div>
                <label className="text-xs text-surface-400 mb-1 block">รายละเอียด</label>
                <input type="text" value={transactionForm.description} onChange={(e) => setTransactionForm({ ...transactionForm, description: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="เช่น เงินเดือน, ค่าอาหาร" />
              </div>
              <div>
                <label className="text-xs text-surface-400 mb-1 block">บัญชีย่อย (ไม่บังคับ)</label>
                <select value={transactionForm.subAccountId} onChange={(e) => setTransactionForm({ ...transactionForm, subAccountId: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500">
                  <option value="">ไม่ระบุ</option>
                  {accountSubAccounts.map(s => (
                    <option key={s.id} value={s.id}>{s.bankId && getBankById(s.bankId) ? getBankById(s.bankId)!.emoji + ' ' : ''}{s.name} ({subAccountLabels[s.type]})</option>
                  ))}
                </select>
              </div>
              <button onClick={handleAddTransaction} className="w-full py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium transition-all">
                บันทึกรายการ
              </button>
            </div>
          </div>
        </div>
      )}

      {qrAccount && <AccountQrModal account={qrAccount} onClose={() => setQrAccount(null)} />}

      {/* Transfer Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-900 border border-surface-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">โอนเงินระหว่างบัญชี</h3>
              <button onClick={() => setShowTransferModal(false)} className="p-1 rounded-lg hover:bg-surface-700 text-surface-400"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-surface-400 mb-1 block">จากบัญชี</label>
                <select value={transferForm.fromSubAccountId} onChange={(e) => setTransferForm({ ...transferForm, fromSubAccountId: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500">
                  <option value="">เลือกบัญชีต้นทาง</option>
                  {accountSubAccounts.map(s => (
                    <option key={s.id} value={s.id}>{s.bankId && getBankById(s.bankId) ? getBankById(s.bankId)!.emoji + ' ' : ''}{s.name} ({formatCurrency(s.balance)})</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-center">
                <ArrowRightLeft size={20} className="text-surface-500" />
              </div>
              <div>
                <label className="text-xs text-surface-400 mb-1 block">ไปบัญชี</label>
                <select value={transferForm.toSubAccountId} onChange={(e) => setTransferForm({ ...transferForm, toSubAccountId: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500">
                  <option value="">เลือกบัญชีปลายทาง</option>
                  {accountSubAccounts.map(s => (
                    <option key={s.id} value={s.id}>{s.bankId && getBankById(s.bankId) ? getBankById(s.bankId)!.emoji + ' ' : ''}{s.name} ({formatCurrency(s.balance)})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-surface-400 mb-1 block">จำนวนเงิน</label>
                <input type="number" value={transferForm.amount || ''} onChange={(e) => setTransferForm({ ...transferForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="0" />
              </div>
              <div>
                <label className="text-xs text-surface-400 mb-1 block">หมายเหตุ</label>
                <input type="text" value={transferForm.description} onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="เช่น โอนเงินเข้ากองทุน" />
              </div>
              <button onClick={handleTransfer} className="w-full py-2.5 bg-secondary-600 hover:bg-secondary-500 text-white rounded-xl font-medium transition-all">
                โอนเงิน
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Family Members Management Modal */}
      {showMemberModal && selectedAccount && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-900 border border-surface-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">จัดการครอบครัว</h3>
              <button onClick={() => setShowMemberModal(false)} className="p-1 rounded-lg hover:bg-surface-700 text-surface-400"><X size={16} /></button>
            </div>

            {/* Existing Members */}
            <div className="space-y-2 mb-4">
              {(selectedAccount.members || []).map(member => (
                <div key={member.id} className="flex items-center gap-3 p-2 bg-surface-800/60 rounded-xl">
                  <div className="w-8 h-8 rounded-full text-sm flex items-center justify-center text-white" style={{ backgroundColor: member.color }}>
                    {member.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-medium text-white">{member.name}</div>
                    <div className="text-[10px] text-surface-400">{member.relationship || 'สมาชิก'}</div>
                  </div>
                  <button onClick={async () => {
                    const updated = (selectedAccount.members || []).filter(m => m.id !== member.id)
                    await updateAccount(selectedAccount.id, { members: updated })
                  }} className="p-1 rounded hover:bg-danger/10 text-surface-500 hover:text-danger">
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
              {(selectedAccount.members || []).length === 0 && (
                <div className="text-center py-4 text-surface-500 text-xs">ยังไม่มีสมาชิก</div>
              )}
            </div>

            {/* Add New Member */}
            <div className="border-t border-surface-700 pt-4">
              <p className="text-xs text-surface-400 mb-2">เพิ่มสมาชิกใหม่</p>
              <div className="space-y-2">
                <input type="text" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="ชื่อสมาชิก" />
                <input type="text" value={memberForm.relationship} onChange={(e) => setMemberForm({ ...memberForm, relationship: e.target.value })} className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500" placeholder="ความสัมพันธ์ (เช่น สามี, ภรรยา, ลูก)" />
                <div className="flex gap-2">
                  <div className="flex gap-1.5">
                    {['#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981', '#f97316'].map(c => (
                      <button key={c} onClick={() => setMemberForm({ ...memberForm, color: c })} className={`w-6 h-6 rounded-full transition-all ${memberForm.color === c ? 'ring-2 ring-white ring-offset-1 ring-offset-surface-900' : ''}`} style={{ backgroundColor: c }} />
                    ))}
                  </div>
                  <button onClick={async () => {
                    if (!memberForm.name.trim()) return
                    const newMember: FamilyMember = {
                      id: Date.now().toString(),
                      name: memberForm.name,
                      color: memberForm.color,
                      relationship: memberForm.relationship || undefined,
                      createdAt: new Date().toISOString(),
                    }
                    const members = [...(selectedAccount.members || []), newMember]
                    await updateAccount(selectedAccount.id, { members })
                    setMemberForm({ name: '', relationship: '', color: '#8b5cf6' })
                  }} className="px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-white text-xs rounded-lg transition-all">
                    เพิ่ม
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Permission Analysis Modal */}
      {showPermissionModal && selectedSubForPerms && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-900 border border-surface-700 rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">สิทธิ์การใช้งาน</h3>
                <p className="text-xs text-surface-400 mt-1">{selectedSubForPerms.name} — {USAGE_LABELS[selectedSubForPerms.accountUsage]?.label}</p>
              </div>
              <button onClick={() => setShowPermissionModal(false)} className="p-1 rounded-lg hover:bg-surface-700 text-surface-400"><X size={16} /></button>
            </div>

            {/* Account Purpose */}
            {selectedSubForPerms.accountPurpose && (
              <div className="mb-4 p-3 bg-surface-800/60 rounded-xl">
                <div className="text-[10px] text-surface-400 mb-1">วัตถุประสงค์</div>
                <div className="text-sm text-white">{selectedSubForPerms.accountPurpose}</div>
              </div>
            )}

            {/* Members & Permissions */}
            <div className="space-y-3">
              {(selectedSubForPerms.members || []).map(memberPerm => {
                const member = selectedAccount?.members?.find(m => m.id === memberPerm.memberId)
                if (!member) return null
                const roleInfo = ROLE_LABELS[memberPerm.role]
                return (
                  <div key={memberPerm.memberId} className="p-3 bg-surface-800/60 rounded-xl">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-full text-sm flex items-center justify-center text-white" style={{ backgroundColor: member.color }}>
                        {member.name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-white">{member.name}</div>
                        <div className="text-[10px] text-surface-400">{member.relationship || 'สมาชิก'}</div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ backgroundColor: roleInfo.color + '20', color: roleInfo.color }}>
                        {roleInfo.icon} {roleInfo.label}
                      </span>
                    </div>
                    <div className="flex gap-3 text-[10px]">
                      <span className={memberPerm.canSpend ? 'text-green-400' : 'text-surface-500'}>
                        {memberPerm.canSpend ? '✅ ใช้จ่ายได้' : '❌ ห้ามใช้จ่าย'}
                      </span>
                      <span className={memberPerm.canView ? 'text-blue-400' : 'text-surface-500'}>
                        {memberPerm.canView ? '👁️ ดูได้' : '🙈 ดูไม่ได้'}
                      </span>
                      {memberPerm.spendLimit && (
                        <span className="text-amber-400">💰 จำกัด {formatCurrency(memberPerm.spendLimit)}/ครั้ง</span>
                      )}
                    </div>
                  </div>
                )
              })}
              {(selectedSubForPerms.members || []).length === 0 && (
                <div className="text-center py-6 text-surface-500 text-xs">ไม่มีสิทธิ์ใช้งานร่วม — เฉพาะเจ้าของเท่านั้น</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
