import React, { useState, useMemo } from 'react'
import { BarChart3, PieChart, TrendingUp, TrendingDown } from 'lucide-react'
import { useRecordStore } from '../../core/store/recordStore'
import { DonutChart } from '../common/DonutChart'
import { formatCurrency } from '../../core/utils/finance'
import { parseISO, format, startOfMonth, endOfMonth, subMonths, isWithinInterval } from 'date-fns'
import { th } from 'date-fns/locale'

const EXPENSE_CATEGORIES = [
  { key: 'food', label: 'อาหาร', icon: '🍽️', color: '#fd79a8' },
  { key: 'transport', label: 'ขนส่ง', icon: '🚗', color: '#74b9ff' },
  { key: 'entertainment', label: 'บันเทิง', icon: '🎬', color: '#a29bfe' },
  { key: 'shopping', label: 'ช้อปปิ้ง', icon: '🛒', color: '#fdcb6e' },
  { key: 'bills', label: 'บิล', icon: '📄', color: '#ff7675' },
  { key: 'other', label: 'อื่นๆ', icon: '📦', color: '#636e72' },
]

const INCOME_CATEGORIES = [
  { key: 'salary', label: 'เงินเดือน', icon: '💼', color: '#00b894' },
  { key: 'freelance', label: 'ฟรีแลนซ์', icon: '💻', color: '#00cec9' },
  { key: 'investment', label: 'เงินปันผล', icon: '📈', color: '#0984e3' },
  { key: 'other_income', label: 'อื่นๆ', icon: '💰', color: '#6c5ce7' },
]

type ViewMode = 'breakdown' | 'trend'

export function FinancialReport() {
  const { records } = useRecordStore()
  const [viewMode, setViewMode] = useState<ViewMode>('breakdown')
  const [reportMonth, setReportMonth] = useState(0) // 0 = current month

  const now = new Date()
  const targetMonth = subMonths(now, reportMonth)
  const monthStart = startOfMonth(targetMonth)
  const monthEnd = endOfMonth(targetMonth)

  // Filter records for the target month
  const monthRecords = useMemo(() => {
    return records.filter(r => {
      if (!r.startDate || !r.amount) return false
      try {
        const date = parseISO(r.startDate)
        return isWithinInterval(date, { start: monthStart, end: monthEnd })
      } catch {
        return false
      }
    })
  }, [records, reportMonth])

  // Expense breakdown by category
  const expenseByCategory = useMemo(() => {
    const result: Record<string, number> = {}
    EXPENSE_CATEGORIES.forEach(c => { result[c.key] = 0 })

    monthRecords
      .filter(r => r.financeType === 'expense')
      .forEach(r => {
        const tags = r.tags ? r.tags.split(',').map(t => t.trim().toLowerCase()) : []
        let matched = false
        for (const cat of EXPENSE_CATEGORIES) {
          if (tags.includes(cat.key) || tags.includes(cat.label.toLowerCase())) {
            result[cat.key] += r.amount || 0
            matched = true
            break
          }
        }
        if (!matched) result['other'] += r.amount || 0
      })

    return result
  }, [monthRecords])

  // Income breakdown by category
  const incomeByCategory = useMemo(() => {
    const result: Record<string, number> = {}
    INCOME_CATEGORIES.forEach(c => { result[c.key] = 0 })

    monthRecords
      .filter(r => r.financeType === 'income')
      .forEach(r => {
        const tags = r.tags ? r.tags.split(',').map(t => t.trim().toLowerCase()) : []
        let matched = false
        for (const cat of INCOME_CATEGORIES) {
          if (tags.includes(cat.key) || tags.includes(cat.label.toLowerCase())) {
            result[cat.key] += r.amount || 0
            matched = true
            break
          }
        }
        if (!matched) result['other_income'] += r.amount || 0
      })

    return result
  }, [monthRecords])

  const totalExpense = Object.values(expenseByCategory).reduce((s, v) => s + v, 0)
  const totalIncome = Object.values(incomeByCategory).reduce((s, v) => s + v, 0)

  // Monthly trend (last 6 months)
  const monthlyTrend = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const m = subMonths(now, 5 - i)
      const start = startOfMonth(m)
      const end = endOfMonth(m)
      const monthRecs = records.filter(r => {
        if (!r.startDate || !r.amount) return false
        try {
          const d = parseISO(r.startDate)
          return isWithinInterval(d, { start, end })
        } catch { return false }
      })
      return {
        label: format(m, 'MMM', { locale: th }),
        income: monthRecs.filter(r => r.financeType === 'income').reduce((s, r) => s + (r.amount || 0), 0),
        expense: monthRecs.filter(r => r.financeType === 'expense').reduce((s, r) => s + (r.amount || 0), 0),
      }
    })
  }, [records])

  const maxBarValue = Math.max(1, ...monthlyTrend.map(m => Math.max(m.income, m.expense)))

  // Donut chart segments for expenses
  const expenseSegments = EXPENSE_CATEGORIES
    .filter(c => expenseByCategory[c.key] > 0)
    .map(c => ({
      label: `${c.icon} ${c.label}`,
      value: expenseByCategory[c.key],
      color: c.color,
    }))

  // Donut chart segments for income
  const incomeSegments = INCOME_CATEGORIES
    .filter(c => incomeByCategory[c.key] > 0)
    .map(c => ({
      label: `${c.icon} ${c.label}`,
      value: incomeByCategory[c.key],
      color: c.color,
    }))

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <BarChart3 className="text-primary-400" size={20} />
          <h2 className="text-lg font-semibold text-white">รายงานการเงิน</h2>
        </div>
        <div className="flex items-center gap-2">
          {/* Month selector */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setReportMonth(Math.min(5, reportMonth + 1))}
              className="p-1 rounded hover:bg-surface-700 text-surface-400 hover:text-white text-sm"
            >
              ◀
            </button>
            <span className="text-sm text-surface-300 min-w-[100px] text-center">
              {format(targetMonth, 'MMMM yyyy', { locale: th })}
            </span>
            <button
              onClick={() => setReportMonth(Math.max(0, reportMonth - 1))}
              className="p-1 rounded hover:bg-surface-700 text-surface-400 hover:text-white text-sm"
              disabled={reportMonth === 0}
            >
              ▶
            </button>
          </div>

          {/* View mode toggle */}
          <div className="flex bg-surface-700 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('breakdown')}
              className={`px-3 py-1 rounded-md text-xs transition-colors ${
                viewMode === 'breakdown' ? 'bg-primary-600 text-white' : 'text-surface-400 hover:text-white'
              }`}
            >
              <PieChart size={14} className="inline mr-1" />
              สัดส่วน
            </button>
            <button
              onClick={() => setViewMode('trend')}
              className={`px-3 py-1 rounded-md text-xs transition-colors ${
                viewMode === 'trend' ? 'bg-primary-600 text-white' : 'text-surface-400 hover:text-white'
              }`}
            >
              <BarChart3 size={14} className="inline mr-1" />
              แนวโน้ม
            </button>
          </div>
        </div>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="p-3 rounded-xl bg-surface-700/50">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={14} className="text-success" />
            <span className="text-xs text-surface-400">รายรับ</span>
          </div>
          <p className="text-lg font-bold finance-income">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="p-3 rounded-xl bg-surface-700/50">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown size={14} className="text-danger" />
            <span className="text-xs text-surface-400">รายจ่าย</span>
          </div>
          <p className="text-lg font-bold finance-expense">{formatCurrency(totalExpense)}</p>
        </div>
        <div className="p-3 rounded-xl bg-surface-700/50">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-surface-400">กำไรสุทธิ</span>
          </div>
          <p className={`text-lg font-bold ${totalIncome - totalExpense >= 0 ? 'finance-income' : 'finance-expense'}`}>
            {formatCurrency(totalIncome - totalExpense)}
          </p>
        </div>
      </div>

      {/* Content */}
      {viewMode === 'breakdown' ? (
        <div className="grid grid-cols-2 gap-8">
          {/* Expense Donut */}
          <div>
            <h3 className="text-sm font-semibold text-surface-300 mb-3 text-center">สัดส่วนรายจ่าย</h3>
            {expenseSegments.length > 0 ? (
              <DonutChart
                segments={expenseSegments}
                size={180}
                thickness={22}
                centerValue={formatCurrency(totalExpense)}
                centerLabel="รายจ่ายรวม"
              />
            ) : (
              <div className="flex items-center justify-center h-[180px] text-surface-500 text-sm">
                ไม่มีข้อมูลรายจ่าย
              </div>
            )}
          </div>

          {/* Income Donut */}
          <div>
            <h3 className="text-sm font-semibold text-surface-300 mb-3 text-center">สัดส่วนรายรับ</h3>
            {incomeSegments.length > 0 ? (
              <DonutChart
                segments={incomeSegments}
                size={180}
                thickness={22}
                centerValue={formatCurrency(totalIncome)}
                centerLabel="รายรับรวม"
              />
            ) : (
              <div className="flex items-center justify-center h-[180px] text-surface-500 text-sm">
                ไม่มีข้อมูลรายรับ
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Monthly Trend Bar Chart */
        <div>
          <h3 className="text-sm font-semibold text-surface-300 mb-4 text-center">แนวโน้ม 6 เดือนย้อนหลัง</h3>
          <div className="flex items-end justify-between gap-2 h-48 px-4">
            {monthlyTrend.map((m, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="flex gap-1 items-end h-40 w-full justify-center">
                  {/* Income bar */}
                  <div
                    className="w-5 rounded-t-md bg-success/80 transition-all hover:bg-success"
                    style={{ height: `${(m.income / maxBarValue) * 100}%`, minHeight: m.income > 0 ? 4 : 0 }}
                    title={`รายรับ: ${formatCurrency(m.income)}`}
                  />
                  {/* Expense bar */}
                  <div
                    className="w-5 rounded-t-md bg-danger/80 transition-all hover:bg-danger"
                    style={{ height: `${(m.expense / maxBarValue) * 100}%`, minHeight: m.expense > 0 ? 4 : 0 }}
                    title={`รายจ่าย: ${formatCurrency(m.expense)}`}
                  />
                </div>
                <span className="text-[10px] text-surface-400">{m.label}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-center gap-6 mt-4">
            <div className="flex items-center gap-1.5 text-xs">
              <div className="w-3 h-3 rounded bg-success" />
              <span className="text-surface-400">รายรับ</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <div className="w-3 h-3 rounded bg-danger" />
              <span className="text-surface-400">รายจ่าย</span>
            </div>
          </div>
        </div>
      )}

      <p className="text-[10px] text-surface-500 mt-4">
        💡 แท็กในรายการบันทึกจะถูกใช้จัดกลุ่มอัตโนมัติ (เช่น "food", "salary")
      </p>
    </div>
  )
}
