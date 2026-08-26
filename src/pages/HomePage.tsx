import React, { useMemo, useState } from 'react'
import { Calendar, CheckSquare, FileText, Plus, Target, Wallet } from 'lucide-react'
import { Button } from '../components/common/Button'
import { useRecordStore } from '../core/store/recordStore'
import { useUIStore } from '../core/store/uiStore'
import { useAuthStore } from '../core/store/authStore'
import { formatCurrency } from '../core/utils/finance'
import { daysRemaining, formatDateShort } from '../core/utils/date'
import { filterRecords, recordIsActiveOnDate, recordModules } from '../core/utils/recordFilters'
import { Record } from '../core/types/record'

type DashboardPanel = 'calendar' | 'finance' | 'goals' | 'tasks' | 'notes'

const panelMeta: { [key in DashboardPanel]: { label: string; icon: React.ReactNode; color: string; bg: string } } = {
  calendar: { label: 'กิจกรรมวันนี้', icon: <Calendar size={19} />, color: 'text-primary-300', bg: 'bg-primary-600/20' },
  finance: { label: 'การเงิน', icon: <Wallet size={19} />, color: 'text-emerald-300', bg: 'bg-emerald-500/15' },
  goals: { label: 'เป้าหมาย', icon: <Target size={19} />, color: 'text-cyan-300', bg: 'bg-cyan-500/15' },
  tasks: { label: 'งาน', icon: <CheckSquare size={19} />, color: 'text-amber-300', bg: 'bg-amber-500/15' },
  notes: { label: 'บันทึก', icon: <FileText size={19} />, color: 'text-sky-300', bg: 'bg-sky-500/15' },
}

function SummaryCard({ panel, value, detail, onClick }: { panel: DashboardPanel; value: string | number; detail: string; onClick: () => void }) {
  const meta = panelMeta[panel]
  return (
    <button onClick={onClick} className="text-left card-hover min-w-0 h-[92px]">
      <div className="flex items-start gap-3">
        <div className={`p-2.5 rounded-xl ${meta.bg} ${meta.color}`}>{meta.icon}</div>
        <div className="min-w-0">
          <p className="text-xs text-surface-400 truncate">{meta.label}</p>
          <p className="text-xl font-bold text-white leading-tight mt-1">{value}</p>
          <p className="text-[10px] text-surface-500 truncate mt-0.5">{detail}</p>
        </div>
      </div>
    </button>
  )
}

function RecordObject({ record, onClick }: { record: Record; onClick: () => void }) {
  const isFinance = recordModules(record).includes('finance') && record.amount !== undefined
  const isGoal = Boolean(record.challengeType || record.targetValue !== undefined || record.progress !== undefined)
  return (
    <button onClick={onClick} className="w-full text-left p-3 rounded-xl bg-surface-800/80 border border-surface-700 hover:border-primary-500/50 hover:bg-surface-700/80 transition-colors flex items-center gap-3">
      <div className="w-1 h-11 rounded-full shrink-0" style={{ backgroundColor: record.color || '#6c5ce7' }} />
      <span className="text-xl shrink-0">{record.icon || '📌'}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-white truncate">{record.title}</p>
        <p className="text-[11px] text-surface-500 truncate mt-1">
          {record.startDate ? formatDateShort(record.startDate) : record.description || 'ไม่มีรายละเอียดเพิ่มเติม'}
          {record.startDate && record.startDate > new Date().toISOString() ? ` · อีก ${daysRemaining(record.startDate)} วัน` : ''}
        </p>
      </div>
      <div className="text-right shrink-0">
        {isFinance && <p className={record.financeType === 'income' ? 'text-xs text-success' : 'text-xs text-danger'}>{record.financeType === 'income' ? '+' : '-'}{formatCurrency(record.amount || 0)}</p>}
        {isGoal && record.targetValue !== undefined && <p className="text-[11px] text-primary-300">เป้า {record.targetValue.toLocaleString()}</p>}
        {!isFinance && !isGoal && <span className="text-[10px] text-surface-500">เปิดดู</span>}
      </div>
    </button>
  )
}

export function HomePage() {
  const { records } = useRecordStore()
  const { openRecordForm, setActivePage, selectedFilters, selectedSidebarCards } = useUIStore()
  const { user } = useAuthStore()
  const [selectedPanel, setSelectedPanel] = useState<DashboardPanel>('calendar')
  const today = new Date()
  const filteredRecords = useMemo(() => {
    let filtered = filterRecords(records, selectedFilters, user?.profileId || 'user1')
    if (selectedSidebarCards.length > 0) {
      filtered = filtered.filter(r => selectedSidebarCards.includes(r.id))
    }
    return filtered
  }, [records, selectedFilters, user?.profileId, selectedSidebarCards])

  const todayRecords = useMemo(() => filteredRecords.filter(record => recordIsActiveOnDate(record, today)), [filteredRecords, today])
  const financeRecords = useMemo(() => filteredRecords.filter(record => record.amount !== undefined || recordModules(record).includes('finance')), [filteredRecords])
  const goalRecords = useMemo(() => filteredRecords.filter(record => record.challengeType || record.targetValue !== undefined || record.progress !== undefined || recordModules(record).includes('goal')), [filteredRecords])
  const taskRecords = useMemo(() => filteredRecords.filter(record => recordModules(record).includes('task')), [filteredRecords])
  const noteRecords = useMemo(() => filteredRecords.filter(record => recordModules(record).includes('note') || record.content), [filteredRecords])

  const totalIncome = financeRecords.filter(record => record.financeType === 'income').reduce((sum, record) => sum + (record.amount || 0), 0)
  const totalExpense = financeRecords.filter(record => record.financeType === 'expense').reduce((sum, record) => sum + (record.amount || 0), 0)
  const panelRecords: Record[] = selectedPanel === 'calendar' ? todayRecords : selectedPanel === 'finance' ? financeRecords : selectedPanel === 'goals' ? goalRecords : selectedPanel === 'tasks' ? taskRecords : noteRecords
  const selectedMeta = panelMeta[selectedPanel]

  return (
    <div className="h-full min-h-0 flex flex-col gap-3 overflow-hidden">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white">สวัสดี! 👋</h1>
          <p className="text-xs text-surface-400 mt-0.5">เลือกการ์ดเพื่อเปิดข้อมูลเฉพาะส่วนนั้นในพื้นที่หลัก</p>
        </div>
        <Button icon={<Plus size={16} />} onClick={() => openRecordForm()}>สร้างรายการ</Button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-2 shrink-0">
        <SummaryCard panel="calendar" value={todayRecords.length} detail="รายการที่ทำงานวันนี้" onClick={() => setSelectedPanel('calendar')} />
        <SummaryCard panel="finance" value={formatCurrency(totalIncome - totalExpense)} detail={`รายรับ ${formatCurrency(totalIncome)} · รายจ่าย ${formatCurrency(totalExpense)}`} onClick={() => setSelectedPanel('finance')} />
        <SummaryCard panel="goals" value={goalRecords.length} detail="เป้าหมายและ Active Challenge" onClick={() => setSelectedPanel('goals')} />
        <SummaryCard panel="tasks" value={taskRecords.length} detail="งานที่อยู่ในรายการกรอง" onClick={() => setSelectedPanel('tasks')} />
        <SummaryCard panel="notes" value={noteRecords.length} detail="บันทึกที่อยู่ในรายการกรอง" onClick={() => setSelectedPanel('notes')} />
      </div>

      <section className="flex-1 min-h-0 rounded-2xl border border-surface-700 bg-surface-900/60 p-4 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-lg ${selectedMeta.bg} ${selectedMeta.color}`}>{selectedMeta.icon}</div>
            <div>
              <h2 className="text-base font-semibold text-white">{selectedMeta.label}</h2>
              <p className="text-[11px] text-surface-500">แสดง {panelRecords.length} รายการจากตัวกรองปัจจุบัน</p>
            </div>
          </div>
          {selectedPanel === 'calendar' && <button onClick={() => setActivePage('calendar')} className="text-xs text-primary-300 hover:text-white">เปิดปฏิทินเต็ม</button>}
          {selectedPanel === 'finance' && <button onClick={() => setActivePage('finance')} className="text-xs text-primary-300 hover:text-white">เปิดบัญชีเต็ม</button>}
        </div>
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-2 content-start overflow-hidden">
          {panelRecords.slice(0, 9).map(record => <RecordObject key={record.id} record={record} onClick={() => openRecordForm(record.category, record.id)} />)}
        </div>
        {panelRecords.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-surface-500 text-sm">ยังไม่มีข้อมูลในส่วนนี้ตามตัวกรองปัจจุบัน</div>
        )}
        {panelRecords.length > 9 && <p className="text-[11px] text-surface-500 text-center mt-2 shrink-0">แสดง 9 รายการแรก · ใช้ Filter Panel เพื่อจำกัดผลลัพธ์</p>}
      </section>
    </div>
  )
}
