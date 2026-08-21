import React, { useState } from 'react'
import { Plus, Wallet, TrendingUp, TrendingDown, Calculator } from 'lucide-react'
import { AccountBookCard } from '../components/finance/AccountBookCard'
import { InterestCalculator } from '../components/finance/InterestCalculator'
import { BudgetTracker } from '../components/finance/BudgetTracker'
import { FinancialReport } from '../components/finance/FinancialReport'
import { Button } from '../components/common/Button'
import { Modal } from '../components/common/Modal'
import { Input } from '../components/common/Input'
import { useAccountBookStore } from '../core/store/accountBookStore'
import { useRecordStore } from '../core/store/recordStore'
import { useUIStore } from '../core/store/uiStore'
import { formatCurrency } from '../core/utils/finance'
import { AccountBookType } from '../core/types/record'

export function FinancePage() {
  const { accountBooks, getAccountBooksWithStats, addAccountBook } = useAccountBookStore()
  const { records } = useRecordStore()
  const { openRecordForm } = useUIStore()
  
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [showCalculator, setShowCalculator] = useState(false)
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    type: 'daily_wallet' as AccountBookType,
    targetAmount: '',
    targetDate: '',
    color: '#6c5ce7',
    icon: '💰'
  })
  
  const accountBooksWithStats = getAccountBooksWithStats()
  
  // Calculate total stats
  const totalIncome = records
    .filter(r => r.financeType === 'income')
    .reduce((sum, r) => sum + (r.amount || 0), 0)
  
  const totalExpense = records
    .filter(r => r.financeType === 'expense')
    .reduce((sum, r) => sum + (r.amount || 0), 0)
  
  const handleCreateAccountBook = async () => {
    await addAccountBook({
      name: formData.name,
      type: formData.type,
      targetAmount: formData.targetAmount ? parseFloat(formData.targetAmount) : undefined,
      targetDate: formData.targetDate || undefined,
      color: formData.color,
      icon: formData.icon
    })
    setIsCreateModalOpen(false)
    setFormData({
      name: '',
      type: 'daily_wallet',
      targetAmount: '',
      targetDate: '',
      color: '#6c5ce7',
      icon: '💰'
    })
  }
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">การเงิน</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            icon={<Calculator size={18} />}
            onClick={() => setShowCalculator(!showCalculator)}
          >
            เครื่องคำนวณ
          </Button>
          <Button
            icon={<Plus size={18} />}
            onClick={() => openRecordForm('finance')}
          >
            เพิ่มรายการ
          </Button>
        </div>
      </div>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-success/20 rounded-xl">
              <TrendingUp className="text-success" size={24} />
            </div>
            <div>
              <p className="text-sm text-surface-400">รายรับรวม</p>
              <p className="text-2xl font-bold finance-income">{formatCurrency(totalIncome)}</p>
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-danger/20 rounded-xl">
              <TrendingDown className="text-danger" size={24} />
            </div>
            <div>
              <p className="text-sm text-surface-400">รายจ่ายรวม</p>
              <p className="text-2xl font-bold finance-expense">{formatCurrency(totalExpense)}</p>
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary-600/20 rounded-xl">
              <Wallet className="text-primary-400" size={24} />
            </div>
            <div>
              <p className="text-sm text-surface-400">คงเหลือ</p>
              <p className={`text-2xl font-bold ${totalIncome - totalExpense >= 0 ? 'finance-income' : 'finance-expense'}`}>
                {formatCurrency(totalIncome - totalExpense)}
              </p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Financial Report */}
      <FinancialReport />

      {/* Budget Tracker */}
      <BudgetTracker />

      {/* Interest Calculator */}
      {showCalculator && <InterestCalculator />}
      
      {/* Account Books */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">สมุดบัญชี</h2>
          <Button
            variant="ghost"
            size="sm"
            icon={<Plus size={16} />}
            onClick={() => setIsCreateModalOpen(true)}
          >
            สร้างบัญชีใหม่
          </Button>
        </div>
        
        {accountBooksWithStats.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-12">
            <span className="text-4xl mb-4">📒</span>
            <p className="text-surface-400 mb-4">ยังไม่มีสมุดบัญชี</p>
            <Button onClick={() => setIsCreateModalOpen(true)}>
              สร้างบัญชีแรก
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {accountBooksWithStats.map((book) => (
              <AccountBookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </div>
      
      {/* Create Account Book Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="สร้างสมุดบัญชีใหม่"
      >
        <div className="space-y-4">
          <Input
            label="ชื่อบัญชี"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="เช่น เงินสะสมเที่ยวต่างประเทศ"
          />
          
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">
              ประเภทบัญชี
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as AccountBookType })}
              className="input w-full"
            >
              <option value="daily_wallet">💰 กระเป๋ารายวัน</option>
              <option value="savings_pool">🏦 กองทุนออม</option>
              <option value="loan">📋 เงินกู้</option>
              <option value="credit">💳 บัตรเครดิต</option>
            </select>
          </div>
          
          {formData.type === 'savings_pool' && (
            <>
              <Input
                label="เป้าหมาย (฿)"
                type="number"
                value={formData.targetAmount}
                onChange={(e) => setFormData({ ...formData, targetAmount: e.target.value })}
                placeholder="100000"
              />
              <Input
                label="วันที่เป้าหมาย"
                type="date"
                value={formData.targetDate}
                onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
              />
            </>
          )}
          
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-2">
              สี
            </label>
            <div className="flex gap-2">
              {['#6c5ce7', '#00b894', '#fd79a8', '#fdcb6e', '#74b9ff', '#ff7675'].map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData({ ...formData, color })}
                  className={`w-8 h-8 rounded-full transition-all ${
                    formData.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-800' : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          
          <div className="flex justify-end gap-3 pt-4 border-t border-surface-700">
            <Button variant="ghost" onClick={() => setIsCreateModalOpen(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleCreateAccountBook} disabled={!formData.name}>
              สร้างบัญชี
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
