import React, { useState } from 'react'
import { Calculator, DollarSign, Percent, Calendar } from 'lucide-react'
import { Input } from '../common/Input'
import { Button } from '../common/Button'
import { 
  calculateSimpleInterest, 
  calculateCompoundInterest, 
  calculateCreditCardPayment,
  calculateLoanPayment,
  formatCurrency 
} from '../../core/utils/finance'

type CalculatorType = 'simple' | 'compound' | 'creditCard' | 'loan'

export function InterestCalculator() {
  const [calcType, setCalcType] = useState<CalculatorType>('compound')
  
  // Simple/Compound interest inputs
  const [principal, setPrincipal] = useState('100000')
  const [rate, setRate] = useState('5')
  const [years, setYears] = useState('5')
  
  // Credit card inputs
  const [ccBalance, setCcBalance] = useState('50000')
  const [ccRate, setCcRate] = useState('20')
  const [ccMinPayment, setCcMinPayment] = useState('5')
  
  // Loan inputs
  const [loanAmount, setLoanAmount] = useState('1000000')
  const [loanRate, setLoanRate] = useState('6')
  const [loanYears, setLoanYears] = useState('20')
  
  const renderResult = () => {
    switch (calcType) {
      case 'simple': {
        const result = calculateSimpleInterest(
          parseFloat(principal) || 0,
          parseFloat(rate) || 0,
          parseFloat(years) || 0
        )
        return (
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-surface-400">เงินต้น</span>
              <span className="text-white">{formatCurrency(parseFloat(principal) || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-400">ดอกเบี้ยรวม</span>
              <span className="text-warning">{formatCurrency(result.interest)}</span>
            </div>
            <div className="flex justify-between border-t border-surface-700 pt-3">
              <span className="text-surface-300 font-medium">ยอดรวม</span>
              <span className="text-success font-semibold text-lg">{formatCurrency(result.total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-400">ผ่อนต่อเดือน</span>
              <span className="text-primary-400">{formatCurrency(result.monthlyPayment)}/เดือน</span>
            </div>
          </div>
        )
      }
      
      case 'compound': {
        const result = calculateCompoundInterest(
          parseFloat(principal) || 0,
          parseFloat(rate) || 0,
          parseFloat(years) || 0
        )
        return (
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-surface-400">เงินต้น</span>
              <span className="text-white">{formatCurrency(parseFloat(principal) || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-400">ดอกเบี้ยรวม</span>
              <span className="text-warning">{formatCurrency(result.interest)}</span>
            </div>
            <div className="flex justify-between border-t border-surface-700 pt-3">
              <span className="text-surface-300 font-medium">ยอดรวม</span>
              <span className="text-success font-semibold text-lg">{formatCurrency(result.total)}</span>
            </div>
          </div>
        )
      }
      
      case 'creditCard': {
        const result = calculateCreditCardPayment(
          parseFloat(ccBalance) || 0,
          parseFloat(ccRate) || 0,
          parseFloat(ccMinPayment) || 5
        )
        return (
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-surface-400">หนี้คงเหลือ</span>
              <span className="text-white">{formatCurrency(parseFloat(ccBalance) || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-400">ชำระขั้นต่ำ</span>
              <span className="text-primary-400">{formatCurrency(result.minPayment)}/เดือน</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-400">ดอกเบี้ยรวม</span>
              <span className="text-warning">{formatCurrency(result.totalInterest)}</span>
            </div>
            <div className="flex justify-between border-t border-surface-700 pt-3">
              <span className="text-surface-300 font-medium">ระยะเวลาชำระ</span>
              <span className="text-danger font-semibold">
                {result.monthsToPayoff} เดือน ({Math.round(result.monthsToPayoff / 12)} ปี)
              </span>
            </div>
          </div>
        )
      }
      
      case 'loan': {
        const result = calculateLoanPayment(
          parseFloat(loanAmount) || 0,
          parseFloat(loanRate) || 0,
          parseFloat(loanYears) || 0
        )
        return (
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-surface-400">เงินกู้</span>
              <span className="text-white">{formatCurrency(parseFloat(loanAmount) || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-400">ผ่อนต่อเดือน</span>
              <span className="text-primary-400 font-semibold">{formatCurrency(result.monthlyPayment)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-400">ดอกเบี้ยรวม</span>
              <span className="text-warning">{formatCurrency(result.totalInterest)}</span>
            </div>
            <div className="flex justify-between border-t border-surface-700 pt-3">
              <span className="text-surface-300 font-medium">ยอดชำระรวม</span>
              <span className="text-success font-semibold text-lg">{formatCurrency(result.totalPayment)}</span>
            </div>
          </div>
        )
      }
    }
  }
  
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-6">
        <Calculator className="text-primary-400" size={24} />
        <h3 className="text-lg font-semibold text-white">เครื่องคำนวณดอกเบี้ย</h3>
      </div>
      
      {/* Calculator Type Selector */}
      <div className="flex gap-2 mb-6">
        {[
          { value: 'simple', label: 'ดอกเบี้ยธรรมดา' },
          { value: 'compound', label: 'ดอกเบี้ยทบต้น' },
          { value: 'creditCard', label: 'บัตรเครดิต' },
          { value: 'loan', label: 'สินเชื่อ/เงินกู้' }
        ].map((type) => (
          <button
            key={type.value}
            onClick={() => setCalcType(type.value as CalculatorType)}
            className={`
              px-3 py-2 rounded-lg text-sm transition-all
              ${calcType === type.value
                ? 'bg-primary-600 text-white'
                : 'bg-surface-700 text-surface-400 hover:text-white'
              }
            `}
          >
            {type.label}
          </button>
        ))}
      </div>
      
      {/* Input Fields */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {(calcType === 'simple' || calcType === 'compound') && (
          <>
            <Input
              label="เงินต้น (฿)"
              type="number"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              icon={<DollarSign size={16} />}
            />
            <Input
              label="อัตราดอกเบี้ย (% ต่อปี)"
              type="number"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              icon={<Percent size={16} />}
            />
            <Input
              label="ระยะเวลา (ปี)"
              type="number"
              value={years}
              onChange={(e) => setYears(e.target.value)}
              icon={<Calendar size={16} />}
            />
          </>
        )}
        
        {calcType === 'creditCard' && (
          <>
            <Input
              label="หนี้คงเหลือ (฿)"
              type="number"
              value={ccBalance}
              onChange={(e) => setCcBalance(e.target.value)}
              icon={<DollarSign size={16} />}
            />
            <Input
              label="อัตราดอกเบี้ย (% ต่อปี)"
              type="number"
              value={ccRate}
              onChange={(e) => setCcRate(e.target.value)}
              icon={<Percent size={16} />}
            />
            <Input
              label="ชำระขั้นต่ำ (%)"
              type="number"
              value={ccMinPayment}
              onChange={(e) => setCcMinPayment(e.target.value)}
              icon={<Percent size={16} />}
            />
          </>
        )}
        
        {calcType === 'loan' && (
          <>
            <Input
              label="จำนวนเงินกู้ (฿)"
              type="number"
              value={loanAmount}
              onChange={(e) => setLoanAmount(e.target.value)}
              icon={<DollarSign size={16} />}
            />
            <Input
              label="อัตราดอกเบี้ย (% ต่อปี)"
              type="number"
              value={loanRate}
              onChange={(e) => setLoanRate(e.target.value)}
              icon={<Percent size={16} />}
            />
            <Input
              label="ระยะเวลา (ปี)"
              type="number"
              value={loanYears}
              onChange={(e) => setLoanYears(e.target.value)}
              icon={<Calendar size={16} />}
            />
          </>
        )}
      </div>
      
      {/* Result */}
      <div className="p-4 bg-surface-700/50 rounded-xl">
        <h4 className="text-sm font-medium text-surface-400 mb-4">ผลลัพธ์</h4>
        {renderResult()}
      </div>
    </div>
  )
}
