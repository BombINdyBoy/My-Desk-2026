import React, { useState, useEffect } from 'react'
import { Calendar, Wallet, FileText, Bell, Target, X, Check, CreditCard, Plus, BriefcaseBusiness, CalendarCheck, PiggyBank, BellRing } from 'lucide-react'
import { Modal } from '../common/Modal'
import { Input } from '../common/Input'
import { Button } from '../common/Button'
import { useUIStore } from '../../core/store/uiStore'
import { useRecordStore } from '../../core/store/recordStore'
import { useUserStore } from '../../core/store/userStore'
import { useCustomCategoryStore } from '../../core/store/customCategoryStore'
import { useAuthStore } from '../../core/store/authStore'
import { useBankAccountStore, getBankAccountTypeLabel, getBankAccountTypeIcon } from '../../core/store/bankAccountStore'
import { Record, RecordCategory, ChallengeType, RecordSubType } from '../../core/types/record'
import { BankAccountType } from '../../core/types/bankAccount'
import { THAI_BANKS } from '../../core/data/thaiBanks'
import { toLocalDateTimeInput, dateKey } from '../../core/utils/date'

type FunctionPresetId =
  | 'financial-goal'
  | 'financial-goal-with-note'
  | 'work-plan'
  | 'activity-day'
  | 'workday-check'
  | 'date-reminder'
  | 'event'
  | 'task'
  | 'finance'
  | 'note'
  | 'reminder'
  | 'goal'

interface FunctionPreset {
  id: FunctionPresetId
  label: string
  description: string
  icon: React.ReactNode
  modules: RecordCategory[]
  category: RecordCategory
  goalSubType?: RecordSubType
}

const functionPresets: FunctionPreset[] = [
  { id: 'financial-goal', label: 'เป้าหมายทางการเงิน', description: 'เหตุการณ์ + การเงิน + เป้าหมาย', icon: <PiggyBank size={20} />, modules: ['event', 'finance', 'goal'], category: 'goal', goalSubType: 'financial_goal' },
  { id: 'financial-goal-with-note', label: 'เป้าหมายทางการเงินพร้อมบันทึก', description: 'เหตุการณ์ + บันทึก + เป้าหมาย', icon: <PiggyBank size={20} />, modules: ['event', 'note', 'goal'], category: 'goal', goalSubType: 'financial_goal' },
  { id: 'work-plan', label: 'แผนการทำงาน', description: 'เหตุการณ์ + งาน + เป้าหมาย', icon: <BriefcaseBusiness size={20} />, modules: ['event', 'task', 'goal'], category: 'goal', goalSubType: 'activity_goal' },
  { id: 'activity-day', label: 'วันที่ทำกิจกรรม', description: 'เหตุการณ์ + บันทึก', icon: <CalendarCheck size={20} />, modules: ['event', 'note'], category: 'event' },
  { id: 'workday-check', label: 'เช็ควันทำงาน', description: 'เหตุการณ์ + งาน', icon: <Check size={20} />, modules: ['event', 'task'], category: 'event' },
  { id: 'date-reminder', label: 'การแจ้งเตือนในช่วงวัน', description: 'เหตุการณ์ + แจ้งเตือน', icon: <BellRing size={20} />, modules: ['event', 'reminder'], category: 'event' },
  { id: 'event', label: 'เหตุการณ์ทั่วไป', description: 'นัดหมายหรือกิจกรรมในปฏิทิน', icon: <Calendar size={18} />, modules: ['event'], category: 'event' },
  { id: 'task', label: 'งานทั่วไป', description: 'รายการงานที่ต้องทำ', icon: <Target size={18} />, modules: ['task'], category: 'task' },
  { id: 'finance', label: 'รายการการเงิน', description: 'รายรับ รายจ่าย หรือเงินเก็บ', icon: <Wallet size={18} />, modules: ['finance'], category: 'finance' },
  { id: 'note', label: 'บันทึกทั่วไป', description: 'ข้อความหรือข้อมูลที่ต้องการเก็บไว้', icon: <FileText size={18} />, modules: ['note'], category: 'note' },
  { id: 'reminder', label: 'แจ้งเตือนทั่วไป', description: 'แจ้งเตือนตามเวลาที่กำหนด', icon: <Bell size={18} />, modules: ['reminder'], category: 'reminder' },
  { id: 'goal', label: 'เป้าหมายทั่วไป', description: 'เป้าหมายที่ต้องติดตามความคืบหน้า', icon: <Target size={18} />, modules: ['goal'], category: 'goal' },
]

function getPresetForModules(modules: RecordCategory[], category: RecordCategory): FunctionPresetId {
  const normalized = [...new Set(modules)].sort().join('|')
  const preset = functionPresets.find(item => [...item.modules].sort().join('|') === normalized && item.category === category)
  return preset?.id || (functionPresets.find(item => item.category === category && item.modules.length === 1)?.id || 'event')
}

const colorOptions = [
  '#6c5ce7', '#00b894', '#fd79a8', '#fdcb6e', 
  '#74b9ff', '#a29bfe', '#55efc4', '#ff7675'
]

interface FormData {
  title: string
  description: string
  category: RecordCategory
  color: string
  icon: string
  // Calendar fields
  startDate: string
  endDate: string
  allDay: boolean
  // Finance fields
  amount: string
  financeType: 'income' | 'expense' | 'transfer' | 'savings'
  // Bank account (selector or new)
  bankAccountId: string
  createNewBankAccount: boolean
  // Bank account info (for new account)
  bankName: string
  accountName: string
  accountNumber: string
  bankAccountType: BankAccountType
  // Plan fields
  progress: string
  deadline: string
  // Reminder fields
  reminderTime: string
  repeat: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'
  // Note fields
  content: string
  participantIds: string[]
  scheduleDates: string[]
  activeDates: string[]
  customCategoryId: string
  challengeType: ChallengeType
  challengeUnit: string
  targetValue: string
  targetValueMin: string
  goalSubType: RecordSubType
}

const defaultFormData: FormData = {
  title: '',
  description: '',
  category: 'event',
  color: '#6c5ce7',
  icon: '📅',
  startDate: toLocalDateTimeInput(new Date()),
  endDate: toLocalDateTimeInput(new Date(Date.now() + 3600000)),
  allDay: false,
  amount: '',
  financeType: 'expense',
  bankAccountId: '',
  createNewBankAccount: false,
  bankName: '',
  accountName: '',
  accountNumber: '',
  bankAccountType: 'savings',
  progress: '0',
  deadline: '',
  reminderTime: '',
  repeat: 'none',
  content: '',
  participantIds: ['user1', 'user2'],
  scheduleDates: [dateKey(new Date())],
  activeDates: [dateKey(new Date())],
  customCategoryId: '',
  challengeType: 'currency',
  challengeUnit: 'บาท',
  targetValue: '',
  targetValueMin: '',
  goalSubType: undefined
}

function dateKeysBetween(start: Date, end: Date): string[] {
  const dates: string[] = []
  const current = new Date(start.getFullYear(), start.getMonth(), start.getDate())
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate())
  const first = current <= last ? current : last
  const finish = current <= last ? last : current
  while (first <= finish) {
    dates.push(dateKey(first))
    first.setDate(first.getDate() + 1)
  }
  return dates
}

export function RecordForm() {
  const { isRecordFormOpen, editingRecordId, recordFormCategory, selectedDateRange, selectedCalendarDates, closeRecordForm, setSelectedDateRange, setSelectedCalendarDates } = useUIStore()
  const { records, addRecord, updateRecord } = useRecordStore()
  const { users } = useUserStore()
  const { categories, addCategory } = useCustomCategoryStore()
  const { user } = useAuthStore()
  
  const [formData, setFormData] = useState<FormData>(defaultFormData)
  const [enabledModules, setEnabledModules] = useState<RecordCategory[]>([])
  const [selectedPreset, setSelectedPreset] = useState<FunctionPresetId>('event')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryIcon, setNewCategoryIcon] = useState('🏕️')
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const editingRecord = editingRecordId ? records.find(r => r.id === editingRecordId) : null
  
  useEffect(() => {
    if (editingRecord) {
      setFormData({
        title: editingRecord.title,
        description: editingRecord.description || '',
        category: editingRecord.category,
        color: editingRecord.color || '#6c5ce7',
        icon: editingRecord.icon || '📅',
        startDate: editingRecord.startDate ? toLocalDateTimeInput(new Date(editingRecord.startDate)) : toLocalDateTimeInput(new Date()),
        endDate: editingRecord.endDate ? toLocalDateTimeInput(new Date(editingRecord.endDate)) : toLocalDateTimeInput(new Date(Date.now() + 3600000)),
        allDay: editingRecord.allDay || false,
        amount: editingRecord.amount?.toString() || '',
        financeType: editingRecord.financeType || 'expense',
        bankAccountId: editingRecord.bankAccountId || '',
        createNewBankAccount: false,
        bankName: editingRecord.bankName || '',
        accountName: editingRecord.accountName || '',
        accountNumber: editingRecord.accountNumber || '',
        bankAccountType: 'savings',
        progress: editingRecord.progress?.toString() || '0',
        deadline: editingRecord.deadline?.slice(0, 16) || '',
        reminderTime: editingRecord.reminderTime?.slice(0, 16) || '',
        repeat: editingRecord.repeat || 'none',
        content: editingRecord.content || '',
        participantIds: editingRecord.participantIds || (editingRecord.owner ? [editingRecord.owner] : ['user1', 'user2']),
        scheduleDates: editingRecord.startDate && editingRecord.endDate
          ? dateKeysBetween(new Date(editingRecord.startDate), new Date(editingRecord.endDate))
          : editingRecord.activeDates || [],
        activeDates: editingRecord.activeDates || [],
        customCategoryId: editingRecord.customCategoryId || '',
        challengeType: editingRecord.challengeType || 'currency',
        challengeUnit: editingRecord.challengeUnit || 'บาท',
        targetValue: editingRecord.targetValue?.toString() || '',
        targetValueMin: editingRecord.targetValueMin?.toString() || '',
        goalSubType: editingRecord.recordSubType || undefined
      })
      const modules = editingRecord.modules?.length ? editingRecord.modules : [editingRecord.category]
      setEnabledModules(modules)
      setSelectedPreset(getPresetForModules(modules, editingRecord.category))
    } else {
      const startDate = selectedDateRange
        ? toLocalDateTimeInput(selectedDateRange.start)
        : defaultFormData.startDate
      const endDate = selectedDateRange
        ? toLocalDateTimeInput(selectedDateRange.end)
        : defaultFormData.endDate
      const selectedKeys = selectedCalendarDates.map(dateKey)
      const rangeDates = selectedDateRange
        ? dateKeysBetween(selectedDateRange.start, selectedDateRange.end)
        : [dateKey(new Date())]
      const activeDates = selectedKeys.length ? selectedKeys : rangeDates
      setFormData({ ...defaultFormData, startDate, endDate, allDay: Boolean(selectedDateRange), scheduleDates: rangeDates, activeDates })
      const preset = functionPresets.find(item => item.category === recordFormCategory && item.modules.length === 1) || functionPresets[6]
      setSelectedPreset(preset.id)
      setEnabledModules(preset.modules)
      setFormData(current => ({ ...current, category: preset.category }))
    }
  }, [editingRecord, recordFormCategory, isRecordFormOpen, selectedDateRange, selectedCalendarDates])
  
  const handlePresetChange = (preset: FunctionPreset) => {
    setSelectedPreset(preset.id)
    setEnabledModules(preset.modules)
    setFormData(current => ({
      ...current,
      category: preset.category,
      goalSubType: preset.goalSubType
    }))
  }

  const handleCreateCategory = async () => {
    const name = newCategoryName.trim()
    if (!name) {
      setFormError('กรุณาพิมพ์ชื่อประเภทใหม่ก่อนกดเพิ่ม')
      return
    }

    try {
      const category = await addCategory({ name, icon: newCategoryIcon || '🏷️', color: '#00b894', createdBy: user?.profileId || 'user1' })
      setFormData(current => ({ ...current, customCategoryId: category.id }))
      setNewCategoryName('')
      setFormError('')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'ไม่สามารถเพิ่มประเภทได้')
    }
  }
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const title = formData.title.trim()
    if (!title) {
      setFormError('กรุณากรอกชื่อรายการก่อนกดสร้างรายการ')
      return
    }
    if (enabledModules.includes('event')) {
      const startDate = new Date(formData.startDate)
      const endDate = new Date(formData.endDate)
      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
        setFormError('กรุณาระบุวันที่เริ่มและวันที่สิ้นสุดให้ถูกต้อง')
        return
      }
    }
    if (isSubmitting) return
    setIsSubmitting(true)
    setFormError('')
    
    try {
      const recordData: Partial<Record> = {
      title,
      description: formData.description,
      category: formData.category,
      modules: enabledModules,
      color: formData.color,
      icon: formData.icon,
      customCategoryId: formData.customCategoryId || undefined,
      participantIds: formData.participantIds,
      createdBy: editingRecord?.createdBy || user?.profileId || 'user1'
    }
    
    // Add enabled modules
    if (enabledModules.includes('event')) {
      recordData.startDate = new Date(formData.startDate).toISOString()
      recordData.endDate = new Date(formData.endDate).toISOString()
      recordData.allDay = formData.allDay
      recordData.activeDates = formData.activeDates
      if (formData.repeat !== 'none') {
        recordData.repeat = formData.repeat
      }
    }
    
    if (enabledModules.includes('finance') && formData.amount) {
      recordData.amount = parseFloat(formData.amount)
      recordData.financeType = formData.financeType
      
      // Handle bank account
      if (formData.createNewBankAccount && (formData.bankAccountType === 'cash' ? formData.accountName : formData.bankName)) {
        // Create new bank account
        const { addAccount } = useBankAccountStore.getState()
        const isCashAccount = formData.bankAccountType === 'cash'
        const newAccount = await addAccount({
          name: isCashAccount ? formData.accountName : formData.bankName,
          bankName: isCashAccount ? 'เงินสด' : formData.bankName,
          accountName: formData.accountName,
          accountNumber: isCashAccount ? '' : formData.accountNumber,
          type: formData.bankAccountType,
          color: '#6c5ce7',
          icon: getBankAccountTypeIcon(formData.bankAccountType)
        })
        recordData.bankAccountId = newAccount.id
        recordData.bankName = newAccount.bankName
        recordData.accountName = newAccount.accountName
        recordData.accountNumber = newAccount.accountNumber
      } else if (formData.bankAccountId) {
        // Use existing bank account
        const { getAccountById } = useBankAccountStore.getState()
        const account = getAccountById(formData.bankAccountId)
        if (account) {
          recordData.bankAccountId = account.id
          recordData.bankName = account.bankName
          recordData.accountName = account.accountName
          recordData.accountNumber = account.accountNumber
        }
      }
    }
    
    if (enabledModules.includes('goal')) {
      recordData.recordType = 'goal'
      recordData.recordSubType = formData.goalSubType
      recordData.progress = parseInt(formData.progress)
      recordData.challengeType = formData.challengeType
      recordData.challengeAggregation = formData.challengeType === 'boolean' ? 'count' : 'sum'
      recordData.targetValue = formData.targetValue ? parseFloat(formData.targetValue) : undefined
      recordData.targetValueMin = formData.targetValueMin ? parseFloat(formData.targetValueMin) : undefined
      recordData.challengeUnit = formData.challengeUnit
      if (formData.deadline) {
        recordData.deadline = new Date(formData.deadline).toISOString()
      }
    }
    
    if (enabledModules.includes('reminder') && formData.reminderTime) {
      recordData.reminderTime = new Date(formData.reminderTime).toISOString()
      recordData.repeat = formData.repeat
      recordData.notification = true
    }
    
    if (enabledModules.includes('note')) {
      recordData.content = formData.content
    }
    
      if (editingRecordId) {
        await updateRecord(editingRecordId, recordData)
      } else {
        await addRecord(recordData as any)
      }
    
      setSelectedDateRange(null)
      setSelectedCalendarDates([])
      closeRecordForm()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'ไม่สามารถบันทึกรายการได้')
    } finally {
      setIsSubmitting(false)
    }
  }
  
  const hasModule = (category: RecordCategory) => enabledModules.includes(category)
  
  return (
    <Modal
      isOpen={isRecordFormOpen}
      onClose={closeRecordForm}
      title={editingRecordId ? 'แก้ไขรายการ' : 'สร้างรายการใหม่'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Module Selection */}
        <div>
          <label className="block text-sm font-medium text-surface-300 mb-3">
            เลือกฟังก์ชันที่ต้องการ
          </label>
          <p className="text-xs text-surface-500 mb-3">เลือกหนึ่งฟังก์ชัน ระบบจะเปิดหัวข้อที่เกี่ยวข้องให้อัตโนมัติ</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {functionPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetChange(preset)}
                className={`flex items-start gap-3 px-3 py-3 rounded-lg border text-left transition-all ${
                  selectedPreset === preset.id
                    ? 'bg-primary-600/20 border-primary-500 text-primary-300'
                    : 'bg-surface-700 border-surface-600 text-surface-400 hover:border-surface-500'
                }`}
              >
                <span className="mt-0.5">{preset.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm">{preset.label}</span>
                    {selectedPreset === preset.id && <Check size={15} />}
                  </span>
                  <span className="block text-[11px] text-surface-500 mt-1">{preset.description}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        
        {/* Basic Info */}
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Input
              label="ชื่อรายการ"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="กรอกชื่อรายการ..."
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">
              ไอคอน
            </label>
            <input
              type="text"
              value={formData.icon}
              onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
              className="input w-16 text-center text-xl"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">
              สี
            </label>
            <div className="flex gap-2">
              {colorOptions.map((color) => (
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
        </div>

        {/* Custom category */}
        <div className="p-4 bg-surface-700/50 rounded-xl space-y-3">
          <label className="block text-sm font-medium text-surface-300">ประเภทกำกับรายการ</label>
          <div className="flex gap-2">
            <select
              value={formData.customCategoryId}
              onChange={(e) => setFormData({ ...formData, customCategoryId: e.target.value })}
              className="input flex-1"
            >
              <option value="">ไม่ระบุประเภทกำกับ</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.icon} {category.name}</option>)}
            </select>
            <input value={newCategoryIcon} onChange={e => setNewCategoryIcon(e.target.value)} className="input w-14 text-center" aria-label="ไอคอนประเภทใหม่" />
            <input value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} placeholder="ประเภทใหม่" className="input w-32" />
            <Button type="button" variant="secondary" onClick={handleCreateCategory} disabled={!newCategoryName.trim()}>เพิ่ม</Button>
          </div>
          {formError && <p className="text-xs text-danger mt-2" role="alert">{formError}</p>}
        </div>
        
        {/* Calendar Module */}
        {hasModule('event') && (
          <div className="p-4 bg-surface-700/50 rounded-xl space-y-4">
            <h3 className="font-medium text-white flex items-center gap-2">
              <Calendar size={18} /> ข้อมูลปฏิทิน
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="วันที่เริ่ม"
                type="datetime-local"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              />
              <Input
                label="วันที่สิ้นสุด"
                type="datetime-local"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-surface-300">
              <input
                type="checkbox"
                checked={formData.allDay}
                onChange={(e) => setFormData({ ...formData, allDay: e.target.checked })}
                className="w-4 h-4 rounded bg-surface-600 border-surface-500"
              />
              <span>ตลอดวัน</span>
            </label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-1">
                  🔁 ทำซ้ำ
                </label>
                <select
                  value={formData.repeat}
                  onChange={(e) => setFormData({ ...formData, repeat: e.target.value as any })}
                  className="input w-full"
                >
                  <option value="none">ไม่ทำซ้ำ</option>
                  <option value="daily">ทุกวัน</option>
                  <option value="weekly">ทุกสัปดาห์ (วันเดียวกัน)</option>
                  <option value="monthly">ทุกเดือน (วันที่เดียวกัน)</option>
                  <option value="yearly">ทุกปี (วันเดียวกัน)</option>
                </select>
              </div>
              {formData.repeat !== 'none' && (
                <div className="flex items-end">
                  <div className="px-3 py-2 bg-primary-600/15 border border-primary-500/30 rounded-lg text-xs text-primary-300">
                    {formData.repeat === 'daily' && '📅 จะแสดงทุกวันในช่วงวันที่กำหนด'}
                    {formData.repeat === 'weekly' && `📅 จะแสดงทุก${['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'][new Date(formData.startDate).getDay()]}`} 
                    {formData.repeat === 'monthly' && `📅 จะแสดงทุกวันที่ ${new Date(formData.startDate).getDate()} ของทุกเดือน`}
                    {formData.repeat === 'yearly' && `📅 จะแสดงวันที่ ${new Date(formData.startDate).getDate()} ${new Date(formData.startDate).toLocaleDateString('th-TH', { month: 'long' })} ของทุกปี`}
                  </div>
                </div>
              )}
            </div>
            {formData.scheduleDates.length > 0 && (
              <div>
                <div className="text-xs text-surface-400 mb-2">วันที่ใช้งาน (ปิด/เปิดได้ภายหลัง)</div>
                <div className="flex flex-wrap gap-1.5">
                  {[...formData.scheduleDates].sort().map(date => {
                    const enabled = formData.activeDates.includes(date)
                    return <button key={date} type="button" onClick={() => setFormData(current => ({ ...current, activeDates: enabled ? current.activeDates.filter(item => item !== date) : [...current.activeDates, date] }))} className={`px-2 py-1 rounded text-xs ${enabled ? 'bg-success/20 text-success' : 'bg-surface-600 text-surface-500'}`}>{date}</button>
                  })}
                </div>
                <p className="text-[11px] text-surface-500 mt-1">วันที่ที่ปิดจะยังอยู่ในกรอบ Start/End แต่จะไม่เปิดให้บันทึกภารกิจ</p>
              </div>
            )}
          </div>
        )}
        
        {/* Finance Module */}
        {hasModule('finance') && (
          <div className="p-4 bg-surface-700/50 rounded-xl space-y-4">
            <h3 className="font-medium text-white flex items-center gap-2">
              <Wallet size={18} /> ข้อมูลการเงิน
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="จำนวนเงิน (฿)"
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0.00"
              />
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-1">
                  ประเภท
                </label>
                <select
                  value={formData.financeType}
                  onChange={(e) => setFormData({ ...formData, financeType: e.target.value as any })}
                  className="input w-full"
                >
                  <option value="income">รายรับ 💰</option>
                  <option value="expense">รายจ่าย 💸</option>
                  <option value="transfer">โอน</option>
                  <option value="savings">ออม</option>
                </select>
              </div>
            </div>
            {/* Bank account selector */}
            <div className="pt-3 border-t border-surface-600 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs text-surface-400">บัญชีที่ใช้เก็บ (ถ้ามี)</div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, createNewBankAccount: !formData.createNewBankAccount })}
                  className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1"
                >
                  <Plus size={12} /> {formData.createNewBankAccount ? 'เลือกบัญชีเดิม' : 'สร้างบัญชีใหม่'}
                </button>
              </div>
              
              {!formData.createNewBankAccount ? (
                // Select existing bank account
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-1">เลือกบัญชี</label>
                  <select
                    value={formData.bankAccountId}
                    onChange={(e) => setFormData({ ...formData, bankAccountId: e.target.value })}
                    className="input w-full"
                  >
                    <option value="">— ไม่ระบุบัญชี —</option>
                    {useBankAccountStore.getState().accounts.map(account => (
                      <option key={account.id} value={account.id}>
                        {getBankAccountTypeIcon(account.type)} {account.type === 'cash' ? account.accountName : `${account.bankName} - ${account.accountName} (${account.accountNumber})`}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                // Create new bank account
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-surface-300 mb-1">ประเภทบัญชี</label>
                    <select
                      value={formData.bankAccountType}
                      onChange={(e) => setFormData({ ...formData, bankAccountType: e.target.value as BankAccountType })}
                      className="input w-full"
                    >
                      <option value="savings">🏦 เงินเก็บ</option>
                      <option value="income_expense">💰 รายรับ/รายจ่าย</option>
                      <option value="family">👨‍👩‍👧‍👦 บัญชีครอบครัว</option>
                      <option value="company">🏢 บัญชีบริษัท</option>
                      <option value="cash">💵 เงินสด</option>
                      <option value="other">📋 อื่นๆ</option>
                    </select>
                  </div>
                  {formData.bankAccountType !== 'cash' && (
                    <div>
                      <label className="block text-sm font-medium text-surface-300 mb-1">ธนาคาร</label>
                      <select
                        value={formData.bankName}
                        onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                        className="input w-full"
                      >
                        <option value="">เลือกธนาคาร</option>
                        {THAI_BANKS.map(bank => (
                          <option key={bank.id} value={bank.name}>{bank.emoji} {bank.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <Input
                    label={formData.bankAccountType === 'cash' ? 'ชื่อบัญชี / วัตถุประสงค์' : 'ชื่อบัญชี'}
                    value={formData.accountName}
                    onChange={(e) => setFormData({ ...formData, accountName: e.target.value })}
                    placeholder={formData.bankAccountType === 'cash' ? 'เช่น ค่าใช้จ่ายประจำวัน' : 'ชื่อบนบัญชี'}
                  />
                  {formData.bankAccountType !== 'cash' && (
                    <Input
                      label="เลขบัญชี"
                      value={formData.accountNumber}
                      onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                      placeholder="xxx-x-x-x-x"
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Goal Module */}
        {hasModule('goal') && (() => {
          const hasFinance = hasModule('finance')
          const isCurrency = hasFinance || formData.goalSubType === 'financial_goal'
          const maxDays = formData.activeDates.length || 1

          if (!formData.goalSubType) {
            return (
              <div className="p-4 bg-surface-700/50 rounded-xl space-y-4">
                <h3 className="font-medium text-white flex items-center gap-2">
                  <Target size={18} /> เลือกประเภทเป้าหมาย
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, goalSubType: 'financial_goal', challengeType: 'currency', challengeUnit: 'บาท' })}
                    className="flex flex-col items-center gap-2 p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 transition-all"
                  >
                    <span className="text-2xl">💰</span>
                    <span className="text-sm font-medium text-white">เป้าหมายการเงิน</span>
                    <span className="text-[10px] text-surface-400">เก็บเงิน ตั้ง금 savings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, goalSubType: 'activity_goal', challengeType: 'number', challengeUnit: 'ครั้ง' })}
                    className="flex flex-col items-center gap-2 p-4 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 transition-all"
                  >
                    <span className="text-2xl">🏃</span>
                    <span className="text-sm font-medium text-white">เป้าหมายกิจกรรม</span>
                    <span className="text-[10px] text-surface-400">ออกกำลัง ลดน้ำหนัก ท่องเที่ยว</span>
                  </button>
                </div>
              </div>
            )
          }

          return (
            <div className="p-4 bg-surface-700/50 rounded-xl space-y-4">
              <h3 className="font-medium text-white flex items-center gap-2">
                <Target size={18} /> แผนงานและเป้าหมาย
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {/* Challenge type selection */}
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-surface-300 mb-1">ชนิดภารกิจ</label>
                  <div className="flex gap-2">
                    {isCurrency ? (
                      <button type="button" onClick={() => setFormData({ ...formData, challengeType: 'currency', challengeUnit: 'บาท' })}
                        className={`px-4 py-2 rounded-lg transition-all ${formData.challengeType === 'currency' ? 'bg-primary-600 text-white ring-2 ring-primary-400' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
                        💰 สกุลเงิน
                      </button>
                    ) : (
                      <>
                        <button type="button" onClick={() => setFormData({ ...formData, challengeType: 'number', challengeUnit: 'ครั้ง' })}
                          className={`px-4 py-2 rounded-lg transition-all ${formData.challengeType === 'number' ? 'bg-primary-600 text-white ring-2 ring-primary-400' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
                          🔢 จำนวน
                        </button>
                        <button type="button" onClick={() => setFormData({ ...formData, challengeType: 'day', challengeUnit: 'วัน' })}
                          className={`px-4 py-2 rounded-lg transition-all ${formData.challengeType === 'day' ? 'bg-primary-600 text-white ring-2 ring-primary-400' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
                          📅 วัน
                        </button>
                        <button type="button" onClick={() => setFormData({ ...formData, challengeType: 'boolean', challengeUnit: 'ครั้ง' })}
                          className={`px-4 py-2 rounded-lg transition-all ${formData.challengeType === 'boolean' ? 'bg-primary-600 text-white ring-2 ring-primary-400' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
                          ☑️ ทำ/ไม่ทำ
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {/* Unit selection for number/day type */}
                {!isCurrency && formData.challengeType !== 'boolean' && (
                  <div>
                    <label className="block text-sm font-medium text-surface-300 mb-1">หน่วย</label>
                    <select value={formData.challengeUnit} onChange={e => setFormData({ ...formData, challengeUnit: e.target.value })} className="input w-full">
                      <option value="ครั้ง">ครั้ง</option>
                      <option value="รอบ">รอบ</option>
                      <option value="วัน">วัน</option>
                    </select>
                  </div>
                )}
                {/* Currency goal */}
                {isCurrency && formData.challengeType === 'currency' && (
                  <>
                    <Input label="เป้าหมาย (สูงสุด)" type="number" min="0" value={formData.targetValue} onChange={e => setFormData({ ...formData, targetValue: e.target.value })} placeholder="1200" />
                    <Input label="หน่วย" value={formData.challengeUnit} onChange={e => setFormData({ ...formData, challengeUnit: e.target.value })} placeholder="บาท" />
                  </>
                )}
                {/* Number type goals */}
                {formData.challengeType === 'number' && (
                  <>
                    <Input label="เป้าหมายต่ำสุด" type="number" min="0" value={formData.targetValueMin} onChange={e => setFormData({ ...formData, targetValueMin: e.target.value })} placeholder="10" />
                    <Input label="เป้าหมายสูงสุด" type="number" min="0" value={formData.targetValue} onChange={e => setFormData({ ...formData, targetValue: e.target.value })} placeholder="30" />
                  </>
                )}
                {/* Day type: auto-calc max days from calendar */}
                {formData.challengeType === 'day' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-surface-300 mb-1">จำนวนวันทั้งหมด (จากปฎิทิน)</label>
                      <div className="px-4 py-2 bg-surface-600 rounded-lg text-white font-medium">
                        {maxDays} วัน
                      </div>
                    </div>
                    <Input label="เป้าหมายต่ำสุด (วัน)" type="number" min="1" max={maxDays} value={formData.targetValueMin} onChange={e => setFormData({ ...formData, targetValueMin: e.target.value })} placeholder="10" />
                    <div className="col-span-2">
                      <div className="text-xs text-surface-400">เป้าหมายสูงสุด: {maxDays} วัน (นับจากวันที่เลือกในปฎิทิน)</div>
                    </div>
                  </>
                )}
                {formData.challengeType === 'boolean' && (
                  <div className="col-span-2">
                    <div className="px-4 py-2 bg-surface-600 rounded-lg text-sm text-surface-300">
                      ☑️ ทำหรือไม่ทำ — บันทึกผลลัพธ์เป็น Yes/No ในแต่ละวัน
                    </div>
                  </div>
                )}
              </div>
              <Input
                label="ความคืบหน้า (%)"
                type="number"
                min="0"
                max="100"
                value={formData.progress}
                onChange={(e) => setFormData({ ...formData, progress: e.target.value })}
              />
              <div className="w-full bg-surface-600 rounded-full h-2">
                <div 
                  className="bg-primary-500 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(100, parseInt(formData.progress) || 0)}%` }}
                />
              </div>
            </div>
          )
        })()}
        
        {/* Reminder Module */}
        {hasModule('reminder') && (
          <div className="p-4 bg-surface-700/50 rounded-xl space-y-4">
            <h3 className="font-medium text-white flex items-center gap-2">
              <Bell size={18} /> แจ้งเตือน
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="วันเวลาแจ้งเตือน"
                type="datetime-local"
                value={formData.reminderTime}
                onChange={(e) => setFormData({ ...formData, reminderTime: e.target.value })}
              />
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-1">
                  ทำซ้ำ
                </label>
                <select
                  value={formData.repeat}
                  onChange={(e) => setFormData({ ...formData, repeat: e.target.value as any })}
                  className="input w-full"
                >
                  <option value="none">ไม่ทำซ้ำ</option>
                  <option value="daily">ทุกวัน</option>
                  <option value="weekly">ทุกสัปดาห์</option>
                  <option value="monthly">ทุกเดือน</option>
                  <option value="yearly">ทุกปี</option>
                </select>
              </div>
            </div>
          </div>
        )}
        
        {/* Note Module */}
        {hasModule('note') && (
          <div className="p-4 bg-surface-700/50 rounded-xl space-y-4">
            <h3 className="font-medium text-white flex items-center gap-2">
              <FileText size={18} /> บันทึก
            </h3>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              placeholder="เขียนบันทึก..."
              className="input w-full h-32 resize-none"
            />
          </div>
        )}
        
        {/* Participants */}
        <div className="p-4 bg-surface-700/50 rounded-xl space-y-3">
          <h3 className="font-medium text-white flex items-center gap-2 text-sm">
            👥 ผู้มีสิทธิ์เห็นและทำภารกิจ
          </h3>
          <div className="flex gap-2">
            {users.map(user => (
              <button
                key={user.id}
                type="button"
                onClick={() => setFormData(current => ({ ...current, participantIds: current.participantIds.includes(user.id) ? current.participantIds.filter(id => id !== user.id) : [...current.participantIds, user.id] }))}
                className={`px-3 py-2 rounded-lg border text-xs transition-all flex items-center gap-1.5 ${
                  formData.participantIds.includes(user.id)
                    ? 'text-white ring-1'
                    : 'bg-surface-700 border-surface-600 text-surface-400 hover:border-surface-500'
                }`}
                style={formData.participantIds.includes(user.id) ? { backgroundColor: user.color + '30', borderColor: user.color} : undefined}
              >
                <span>{user.avatar}</span>
                {user.name}
              </button>
            ))}
          </div>
        </div>
        
        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-surface-700">
          <Button type="button" variant="ghost" onClick={closeRecordForm}>
            ยกเลิก
          </Button>
          <Button type="submit">
            {isSubmitting ? 'กำลังบันทึก...' : editingRecordId ? 'บันทึกการแก้ไข' : 'สร้างรายการ'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
