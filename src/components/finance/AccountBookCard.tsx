import React from 'react'
import { Wallet, TrendingUp, TrendingDown, Target, Edit, Trash2 } from 'lucide-react'
import { AccountBookWithStats } from '../../core/types/record'
import { formatCurrency } from '../../core/utils/finance'
import { useUIStore } from '../../core/store/uiStore'
import { useAccountBookStore } from '../../core/store/accountBookStore'

interface AccountBookCardProps {
  book: AccountBookWithStats
}

const typeConfig = {
  daily_wallet: { icon: '💰', label: 'กระเป๋ารายวัน', color: 'text-primary-400' },
  savings_pool: { icon: '🏦', label: 'กองทุนออม', color: 'text-success' },
  loan: { icon: '📋', label: 'เงินกู้', color: 'text-danger' },
  credit: { icon: '💳', label: 'บัตรเครดิต', color: 'text-warning' }
}

export function AccountBookCard({ book }: AccountBookCardProps) {
  const { openRecordForm } = useUIStore()
  const { deleteAccountBook } = useAccountBookStore()
  const config = typeConfig[book.type]
  
  const handleDelete = async () => {
    const confirmed = window.confirm(`ต้องการลบบัญชี "${book.name}" หรือไม่?`)
    if (confirmed) {
      await deleteAccountBook(book.id)
    }
  }
  
  return (
    <div className="card-hover relative overflow-hidden">
      {/* Color bar */}
      <div 
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: book.color || '#6c5ce7' }}
      />
      
      {/* Content */}
      <div className="pl-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{book.icon || config.icon}</span>
            <div>
              <h3 className="font-semibold text-white">{book.name}</h3>
              <p className={`text-sm ${config.color}`}>{config.label}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={() => openRecordForm('finance')}
              className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white"
            >
              <Edit size={14} />
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-danger"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div>
            <p className="text-xs text-surface-400 mb-1">รายรับ</p>
            <p className="text-lg font-semibold finance-income">
              {formatCurrency(book.totalIncome)}
            </p>
          </div>
          <div>
            <p className="text-xs text-surface-400 mb-1">รายจ่าย</p>
            <p className="text-lg font-semibold finance-expense">
              {formatCurrency(book.totalExpense)}
            </p>
          </div>
          <div>
            <p className="text-xs text-surface-400 mb-1">คงเหลือ</p>
            <p className={`text-lg font-semibold ${book.balance >= 0 ? 'finance-income' : 'finance-expense'}`}>
              {formatCurrency(book.balance)}
            </p>
          </div>
        </div>
        
        {/* Progress for savings goals */}
        {book.type === 'savings_pool' && book.targetAmount && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-surface-400 flex items-center gap-1">
                <Target size={14} /> เป้าหมาย
              </span>
              <span className="text-sm text-surface-300">
                {formatCurrency(book.balance)} / {formatCurrency(book.targetAmount)}
              </span>
            </div>
            <div className="w-full bg-surface-600 rounded-full h-2">
              <div 
                className="bg-success h-2 rounded-full transition-all"
                style={{ width: `${Math.min(100, (book.balance / book.targetAmount) * 100)}%` }}
              />
            </div>
            <p className="text-xs text-surface-400 mt-1 text-right">
              {Math.round((book.balance / book.targetAmount) * 100)}%
            </p>
          </div>
        )}
        
        {/* Transaction count */}
        <div className="mt-3 pt-3 border-t border-surface-700">
          <p className="text-xs text-surface-400">
            {book.transactionCount} รายการ
          </p>
        </div>
      </div>
    </div>
  )
}
