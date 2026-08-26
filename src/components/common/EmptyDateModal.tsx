// EmptyDateModal.tsx - -fast Add สำหรับปฎิทิน
// พิมพ์เหมือน LINE Bot แล้วบันทึกเลย!

import React, { useState, useRef, useEffect } from 'react'
import { X, Plus, Calendar, StickyNote, Target, Bell, CheckSquare, TrendingUp, TrendingDown, Banknote, ArrowRight, Zap, Send } from 'lucide-react'
import { useBankAccountStore, getBankAccountTypeLabel, getBankAccountTypeIcon } from '../../core/store/bankAccountStore'
import { useUIStore } from '../../core/store/uiStore'
import { useRecordStore } from '../../core/store/recordStore'
import { useAuthStore } from '../../core/store/authStore'
import { formatDateShort } from '../../core/utils/date'

interface EmptyDateModalProps {
  isOpen: boolean
  date: Date | null
  onClose: () => void
}

// ========== Quick Add Parser (เหมือน LINE Bot) ==========
function parseQuickAdd(text: string): {
  type: 'income' | 'expense' | 'note' | 'task' | 'event'
  amount?: number
  description: string
  category: string
} | null {
  const normalized = text.toLowerCase().trim()
  
  // ถ้าไม่มีข้อความ
  if (!normalized) return null
  
  // ตรวจจับจำนวนเงิน
  const amountMatch = text.match(/(\d[\d,]*\.?\d*)/)
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : undefined
  
  // ตรวจจับประเภทจากคำสำคัญ
  if (/(ซื้อ|จ่าย|เสีย|ค่า|กิน|อาหาร|กาแฟ|ขนม|นม)/.test(normalized)) {
    return {
      type: 'expense',
      amount,
      description: text,
      category: detectCategory(text),
    }
  }
  
  if (/(รับ|ได้เงิน|เงินเดือน|ขาย|รายรับ)/.test(normalized)) {
    return {
      type: 'income',
      amount,
      description: text,
      category: 'salary',
    }
  }
  
  if (/(นัด|พบ|เจอ|meeting)/.test(normalized)) {
    return {
      type: 'event',
      description: text,
      category: 'appointment',
    }
  }
  
  if (/(งาน|task|todo|ส่ง|เคลียร์)/.test(normalized)) {
    return {
      type: 'task',
      description: text,
      category: 'task',
    }
  }
  
  // ถ้ามีจำนวนเงิน → ถือเป็นรายจ่าย
  if (amount) {
    return {
      type: 'expense',
      amount,
      description: text,
      category: 'other',
    }
  }
  
  // ถ้าไม่มีจำนวนเงิน → ถือเป็นโน๊ต
  return {
    type: 'note',
    description: text,
    category: 'note',
  }
}

// ========== Detect Category from Text ==========
function detectCategory(text: string): string {
  const lower = text.toLowerCase()
  
  if (/(กาแฟ|coffee|ชา|นม)/.test(lower)) return 'food'
  if (/(ข้าว|ก๋วยเตี๋ยว|อาหาร|กิน| dinner| lunch| breakfast)/.test(lower)) return 'food'
  if (/(แท็กซี่|รถไฟ|BTS|มอเตอร์ไซค์|น้ำมัน|เดินทาง)/.test(lower)) return 'transport'
  if (/(ค่าไฟ|ค่าน้ำ|ค่าเช่า|บิล)/.test(lower)) return 'bills'
  if (/(เน็ต|โทรศัพท์|internet|phone)/.test(lower)) return 'phone'
  if (/(ซื้อ|ช้อป|shopping|เสื้อผ้า)/.test(lower)) return 'shopping'
  if (/(หมอ|ยา|โรงพยาบาล|สุขภาพ)/.test(lower)) return 'health'
  
  return 'other'
}

// ========== Main Component ==========
export function EmptyDateModal({ isOpen, date, onClose }: EmptyDateModalProps) {
  const { accounts: bankAccounts } = useBankAccountStore()
  const { openRecordForm, setSelectedDate } = useUIStore()
  const { addRecord } = useRecordStore()
  const { user } = useAuthStore()
  
  const [quickInput, setQuickInput] = useState('')
  const [parsedResult, setParsedResult] = useState<ReturnType<typeof parseQuickAdd>>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isOpen])

  // Parse input when it changes
  useEffect(() => {
    if (quickInput.trim()) {
      setParsedResult(parseQuickAdd(quickInput))
    } else {
      setParsedResult(null)
    }
  }, [quickInput])

  if (!isOpen || !date) return null

  const dateStr = formatDateShort(date)

  // ========== Quick Add Save ==========
  const handleQuickSave = async () => {
    if (!parsedResult) return
    
    setIsSaving(true)
    
    try {
      const now = new Date()
      const dateStr = date.toISOString().split('T')[0]
      
      if (parsedResult.type === 'expense' || parsedResult.type === 'income') {
        await addRecord({
          title: parsedResult.description,
          description: parsedResult.category,
          category: 'finance',
          amount: parsedResult.amount || 0,
          financeType: parsedResult.type,
          bankName: 'เงินสด',
          startDate: dateStr,
          endDate: dateStr,
          createdBy: user?.name || 'ไม่ระบุ',
        })
      } else if (parsedResult.type === 'note') {
        await addRecord({
          title: parsedResult.description,
          category: 'note',
          content: parsedResult.description,
          startDate: dateStr,
          endDate: dateStr,
          createdBy: user?.name || 'ไม่ระบุ',
        })
      } else if (parsedResult.type === 'task') {
        await addRecord({
          title: parsedResult.description,
          category: 'task',
          startDate: dateStr,
          endDate: dateStr,
          createdBy: user?.name || 'ไม่ระบุ',
        })
      } else if (parsedResult.type === 'event') {
        await addRecord({
          title: parsedResult.description,
          category: 'event',
          startDate: dateStr,
          endDate: dateStr,
          createdBy: user?.name || 'ไม่ระบุ',
        })
      }
      
      // แสดงผลสำเร็จ
      setShowSuccess(true)
      setTimeout(() => {
        onClose()
      }, 800)
      
    } catch (error) {
      console.error('Error saving:', error)
    } finally {
      setIsSaving(false)
    }
  }

  // ========== Handle Create (ปุ่มเดิม) ==========
  const handleCreate = (category: string) => {
    setSelectedDate(date)
    openRecordForm(category)
    onClose()
  }

  const handleSelectAccount = (accountId: string) => {
    setSelectedDate(date)
    openRecordForm('finance')
    onClose()
  }

  // ========== Category Labels ==========
  const getCategoryLabel = (cat: string) => {
    const labels: Record<string, string> = {
      food: '🍜 อาหาร',
      transport: '🚗 เดินทาง',
      bills: '🏠 ค่าสาธารณูปโภค',
      phone: '📱 โทรศัพท์/เน็ต',
      shopping: '🛒 ช้อปปิ้ง',
      health: '🏥 สุขภาพ',
      salary: '💵 เงินเดือน',
      other: '📦 อื่นๆ',
      note: '📝 โน๊ต',
      task: '☑️ งาน',
      appointment: '📅 นัดหมาย',
    }
    return labels[cat] || '📦 อื่นๆ'
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div>
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Zap size={20} className="text-yellow-400" />
              เพิ่มเร็ว
            </h3>
            <p className="text-sm text-surface-400 mt-1">{dateStr}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* ========== Quick Add Input ========== */}
        <div className="px-5 pb-4">
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && parsedResult && !isSaving) {
                  handleQuickSave()
                }
              }}
              placeholder='พิมพ์เช่น "ซื้อกาแฟ 65" หรือ "รับเงินเดือน 25000"'
              className="w-full px-4 py-3 pr-12 bg-surface-700 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500 placeholder:text-surface-500"
              disabled={isSaving || showSuccess}
            />
            
            {/* Send Button */}
            {parsedResult && (
              <button
                onClick={handleQuickSave}
                disabled={isSaving || showSuccess}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {isSaving ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : showSuccess ? (
                  <span className="text-green-400">✓</span>
                ) : (
                  <Send size={16} />
                )}
              </button>
            )}
          </div>

          {/* Parsed Result Preview */}
          {parsedResult && !showSuccess && (
            <div className="mt-3 p-3 bg-surface-700/50 rounded-xl border border-surface-600">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                    parsedResult.type === 'income' ? 'bg-green-500/20 text-green-400' :
                    parsedResult.type === 'expense' ? 'bg-red-500/20 text-red-400' :
                    'bg-blue-500/20 text-blue-400'
                  }`}>
                    {parsedResult.type === 'income' ? '📈 รายรับ' :
                     parsedResult.type === 'expense' ? '📉 รายจ่าย' :
                     parsedResult.type === 'note' ? '📝 โน๊ต' :
                     parsedResult.type === 'task' ? '☑️ งาน' :
                     '📅 นัดหมาย'}
                  </span>
                  <span className="text-xs text-surface-400">
                    {getCategoryLabel(parsedResult.category)}
                  </span>
                </div>
                {parsedResult.amount && (
                  <span className={`font-bold ${
                    parsedResult.type === 'income' ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {parsedResult.type === 'income' ? '+' : '-'}฿{parsedResult.amount.toLocaleString()}
                  </span>
                )}
              </div>
              <div className="text-xs text-surface-400 mt-2 truncate">
                {parsedResult.description}
              </div>
            </div>
          )}

          {/* Success Message */}
          {showSuccess && (
            <div className="mt-3 p-3 bg-green-500/20 rounded-xl border border-green-500/30 text-center">
              <span className="text-green-400 font-medium">✓ บันทึกสำเร็จ!</span>
            </div>
          )}

          {/* Helper Text */}
          {!parsedResult && !showSuccess && (
            <div className="mt-2 text-[10px] text-surface-500 text-center">
              💡 พิมพ์ภาษาไทยหรือตัวเลข ระบบจะแปลงให้อัตโนมัติ
            </div>
          )}
        </div>

        {/* ========== Divider ========== */}
        <div className="px-5">
          <div className="flex items-center gap-2">
            <div className="flex-1 h-px bg-surface-700" />
            <span className="text-[10px] text-surface-500">หรือเลือกประเภท</span>
            <div className="flex-1 h-px bg-surface-700" />
          </div>
        </div>

        {/* ========== Quick Create Options ========== */}
        <div className="px-5 py-4">
          {/* Row 1: Notes & Appointments */}
          <div className="grid grid-cols-3 gap-2 mb-2">
            <button
              onClick={() => handleCreate('note')}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 transition-all"
            >
              <StickyNote size={24} className="text-amber-400" />
              <span className="text-xs font-medium text-white">โน๊ต</span>
            </button>
            <button
              onClick={() => handleCreate('event')}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 transition-all"
            >
              <Calendar size={24} className="text-cyan-400" />
              <span className="text-xs font-medium text-white">นัดหมาย</span>
            </button>
            <button
              onClick={() => handleCreate('task')}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 transition-all"
            >
              <CheckSquare size={24} className="text-emerald-400" />
              <span className="text-xs font-medium text-white">งาน</span>
            </button>
          </div>

          {/* Row 2: Finance */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleCreate('income')}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-green-500/30 bg-green-500/10 hover:bg-green-500/20 transition-all"
            >
              <TrendingUp size={24} className="text-green-400" />
              <span className="text-xs font-medium text-white">รายรับ</span>
            </button>
            <button
              onClick={() => handleCreate('expense')}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 transition-all"
            >
              <TrendingDown size={24} className="text-red-400" />
              <span className="text-xs font-medium text-white">รายจ่าย</span>
            </button>
            <button
              onClick={() => handleCreate('finance')}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-primary-500/30 bg-primary-600/10 hover:bg-primary-600/20 transition-all"
            >
              <Banknote size={24} className="text-primary-400" />
              <span className="text-xs font-medium text-white">เงินเก็บ</span>
            </button>
          </div>
        </div>

        {/* Existing Bank Accounts */}
        {bankAccounts.length > 0 && (
          <div className="px-5 pb-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-surface-500">อัพเดทข้อมูลบัญชีที่มีอยู่</p>
              <span className="text-xs text-surface-600">{bankAccounts.length} บัญชี</span>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
              {bankAccounts.map(account => (
                <button
                  key={account.id}
                  onClick={() => handleSelectAccount(account.id)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl border border-surface-600 bg-surface-700/50 hover:bg-surface-700 hover:border-primary-500/50 transition-all text-left group"
                >
                  <div className="p-2 bg-primary-600/20 rounded-lg group-hover:bg-primary-600/30 transition-colors">
                    <span className="text-xl">{account.icon || getBankAccountTypeIcon(account.type)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white truncate">{account.bankName}</span>
                      <span className="text-[10px] text-surface-500 bg-surface-600 px-1.5 py-0.5 rounded">
                        {getBankAccountTypeLabel(account.type)}
                      </span>
                    </div>
                    <div className="text-xs text-surface-400 truncate">{account.accountName} • {account.accountNumber}</div>
                  </div>
                  <ArrowRight size={16} className="text-surface-500 group-hover:text-primary-400 transition-colors" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
