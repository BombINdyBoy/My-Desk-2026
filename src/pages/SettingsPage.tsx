import React, { useState } from 'react'
import { Settings, Monitor, Sun, Moon, Globe, Layout, Sidebar as SidebarIcon, PanelBottom, CalendarDays, Clock, Filter, Database, Download, Upload, Keyboard, Calendar, Printer, RefreshCw, User } from 'lucide-react'
import { generateICal, parseICalToRecords, countICalEvents } from '../core/utils/ical'
import { generateRecordsPrintHtml, openPrintWindow } from '../core/utils/export'
import { useRecordStore } from '../core/store/recordStore'
import { Button } from '../components/common/Button'
import { useUIStore } from '../core/store/uiStore'
import { useI18n } from '../core/utils/i18n'
import { useAuthStore } from '../core/store/authStore'

type TabId = 'appearance' | 'data' | 'calendar' | 'navigation' | 'account'

interface TabDef { id: TabId; label: string; icon: React.ReactNode }

const TABS: TabDef[] = [
  { id: 'appearance', label: 'ลักษณะที่ปรากฏ', icon: <Monitor size={16} /> },
  { id: 'data', label: 'ข้อมูล', icon: <Database size={16} /> },
  { id: 'calendar', label: 'ปฏิทิน', icon: <CalendarDays size={16} /> },
  { id: 'navigation', label: 'นำทาง', icon: <Layout size={16} /> },
  { id: 'account', label: 'บัญชี', icon: <User size={16} /> },
]

export function SettingsPage() {
  const { t, language, setLanguage } = useI18n()
  const { user, logout } = useAuthStore()
  const [dataStatus, setDataStatus] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabId>('appearance')
  const { 
    sidebarPosition, setSidebarPosition,
    sidebarMode, setSidebarMode,
    bottomDockMode, setBottomDockMode,
    displayDensity, setDisplayDensity,
    navMode, setNavMode,
    weekStartDay, setWeekStartDay,
    showClock, setShowClock,
    clockFormat, setClockFormat,
    filterMode, setFilterMode,
    theme, setTheme
  } = useUIStore()

  const exportJson = async () => {
    if (!window.electronAPI?.data) return
    try {
      const result = await window.electronAPI.data.exportJson()
      if (!result.canceled) setDataStatus(`ส่งออกข้อมูลทั้งหมดแล้ว: ${result.filePath}`)
    } catch (error) {
      console.error('Export failed:', error)
      setDataStatus('ส่งออกข้อมูลไม่สำเร็จ')
    }
  }

  const exportCsv = async () => {
    if (!window.electronAPI?.data) return
    try {
      const result = await window.electronAPI.data.exportRecordsCsv()
      if (!result.canceled) setDataStatus(`ส่งออกรายการ CSV แล้ว: ${result.filePath}`)
    } catch (error) {
      console.error('CSV export failed:', error)
      setDataStatus('ส่งออก CSV ไม่สำเร็จ')
    }
  }

  const importData = async () => {
    if (!window.electronAPI?.data) return
    if (!window.confirm('การนำเข้า JSON จะแทนที่ข้อมูลปัจจุบันทั้งหมด (CSV จะรวมรายการเข้ากับข้อมูลเดิม) ต้องการดำเนินการต่อหรือไม่?')) return
    try {
      const result = await window.electronAPI.data.import()
      if (!result.canceled) window.location.reload()
    } catch (error) {
      console.error('Import failed:', error)
      setDataStatus('นำเข้าข้อมูลไม่สำเร็จ: โปรดตรวจสอบว่าไฟล์เป็นไฟล์ MyDesk ที่ถูกต้อง')
    }
  }

  const printRecords = () => {
    const { useRecordStore } = require('../core/store/recordStore')
    const records = useRecordStore.getState().records
    const html = generateRecordsPrintHtml(records, 'MyDesk — รายการบันทึกทั้งหมด')
    openPrintWindow(html)
  }

  const exportICal = async () => {
    if (!window.electronAPI?.data) return
    try {
      const result = await window.electronAPI.data.exportICal()
      if (result.canceled || !result.filePath) return
      const { useRecordStore } = await import('../core/store/recordStore')
      const storeRecords = useRecordStore.getState().records
      const icalContent = generateICal(storeRecords)
      const blob = new Blob([icalContent], { type: 'text/calendar;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = result.filePath.split('/').pop() || `mydesk-calendar-${new Date().toISOString().slice(0, 10)}.ics`
      a.click()
      URL.revokeObjectURL(url)
      setDataStatus(`ส่งออกปฏิทิน iCal สำเร็จ: ${result.filePath}`)
    } catch (error) {
      console.error('iCal export failed:', error)
      setDataStatus('ส่งออกปฏิทินไม่สำเร็จ')
    }
  }

  const importICal = async () => {
    if (!window.electronAPI?.data) return
    try {
      const result = await window.electronAPI.data.importICal()
      if (result.canceled || !result.content) return
      const count = countICalEvents(result.content)
      if (count === 0) { setDataStatus('ไม่พบรายการในไฟล์ iCal'); return }
      if (!window.confirm(`พบ ${count} รายการในไฟล์ iCal ต้องการนำเข้าหรือไม่?`)) return
      const newRecords = parseICalToRecords(result.content)
      const { useRecordStore } = await import('../core/store/recordStore')
      const { addRecord } = useRecordStore.getState()
      for (const record of newRecords) { await addRecord(record as any) }
      setDataStatus(`นำเข้าปฏิทินสำเร็จ: ${newRecords.length} รายการ`)
    } catch (error) {
      console.error('iCal import failed:', error)
      setDataStatus('นำเข้าปฏิทินไม่สำเร็จ')
    }
  }

  // ── Tab content renderers ──

  const renderAppearance = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium text-surface-300 mb-3">ธีม</h3>
        <div className="flex gap-2">
          <button onClick={() => setTheme('dark')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${theme === 'dark' ? 'bg-primary-600 text-white ring-2 ring-primary-400' : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'}`}>
            <Moon size={16} /><span>มืด</span>
          </button>
          <button onClick={() => setTheme('light')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${theme === 'light' ? 'bg-primary-600 text-white ring-2 ring-primary-400' : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'}`}>
            <Sun size={16} /><span>สว่าง</span>
          </button>
        </div>
        <p className="text-xs text-surface-500 mt-2">กด <kbd className="px-1.5 py-0.5 bg-surface-700 rounded text-[10px] font-mono">Ctrl+D</kbd> เพื่อสลับธีม</p>
      </div>
      <div>
        <h3 className="text-sm font-medium text-surface-300 mb-3"><Globe size={16} className="inline mr-2" />ภาษา</h3>
        <div className="flex gap-2">
          <button onClick={() => setLanguage('th')} className={`px-4 py-2 rounded-lg transition-all ${language === 'th' ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>🇹🇭 ไทย</button>
          <button onClick={() => setLanguage('en')} className={`px-4 py-2 rounded-lg transition-all ${language === 'en' ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>🇬🇧 English</button>
        </div>
      </div>
      <div>
        <h3 className="text-sm font-medium text-surface-300 mb-3"><Clock size={16} className="inline mr-2" />นาฬิกา</h3>
        <div className="flex gap-2 mb-3">
          <button onClick={() => setShowClock(true)} className={`px-4 py-2 rounded-lg transition-all ${showClock ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>แสดง</button>
          <button onClick={() => setShowClock(false)} className={`px-4 py-2 rounded-lg transition-all ${!showClock ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>ซ่อน</button>
        </div>
        {showClock && (
          <div className="flex gap-2">
            <button onClick={() => setClockFormat('24h')} className={`px-4 py-2 rounded-lg transition-all ${clockFormat === '24h' ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>24 ชม.</button>
            <button onClick={() => setClockFormat('12h')} className={`px-4 py-2 rounded-lg transition-all ${clockFormat === '12h' ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>12 ชม.</button>
          </div>
        )}
      </div>
      <div>
        <h3 className="text-sm font-medium text-surface-300 mb-3">ความหนาแน่น</h3>
        <div className="flex gap-2">
          {[
            { value: 'compact', label: 'กระชับ' },
            { value: 'normal', label: 'ปกติ' },
            { value: 'comfortable', label: 'สะดวกสบาย' }
          ].map((mode) => (
            <button key={mode.value} onClick={() => setDisplayDensity(mode.value as any)}
              className={`px-4 py-2 rounded-lg text-left transition-all ${displayDensity === mode.value ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
              <div className="font-medium">{mode.label}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  const renderData = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium text-surface-300 mb-3">นำเข้า / ส่งออก</h3>
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportJson} icon={<Download size={16} />}>ส่งออกทั้งหมด (JSON)</Button>
          <Button variant="secondary" onClick={exportCsv} icon={<Download size={16} />}>ส่งออกรายการ (CSV)</Button>
          <Button variant="secondary" onClick={importData} icon={<Upload size={16} />}>นำเข้าข้อมูล</Button>
        </div>
        <p className="mt-2 text-xs text-surface-500">JSON คืนค่าฐานข้อมูลทั้งชุด ส่วน CSV ใช้สำหรับนำเข้า/ส่งออกรายการบันทึก</p>
      </div>
      <div className="pt-4 border-t border-surface-700">
        <h3 className="text-sm font-medium text-surface-300 mb-3"><Calendar size={14} className="inline mr-2" />ปฏิทิน (.ics)</h3>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exportICal} icon={<Download size={16} />}>ส่งออกปฏิทิน</Button>
          <Button variant="secondary" onClick={importICal} icon={<Upload size={16} />}>นำเข้าปฏิทิน</Button>
        </div>
        <p className="mt-2 text-xs text-surface-500">รองรับไฟล์ .ics จาก Google Calendar, Apple Calendar, Outlook ฯลฯ</p>
      </div>
      <div className="pt-4 border-t border-surface-700">
        <h3 className="text-sm font-medium text-surface-300 mb-3"><Printer size={14} className="inline mr-2" />พิมพ์</h3>
        <Button variant="secondary" onClick={printRecords} icon={<Printer size={16} />}>พิมพ์รายการทั้งหมด</Button>
      </div>
      {dataStatus && <p className="text-sm text-primary-300 break-all">{dataStatus}</p>}
    </div>
  )

  const renderCalendar = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium text-surface-300 mb-3">วันเริ่มต้นสัปดาห์</h3>
        <div className="flex gap-2">
          <button onClick={() => setWeekStartDay(1)}
            className={`px-4 py-2 rounded-lg transition-all ${weekStartDay === 1 ? 'bg-primary-600 text-white ring-2 ring-primary-400' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
            <div className="font-medium">วันจันทร์</div>
            <div className="text-xs opacity-70">จ. อ. พ. พฤ. ศ. ส. อา.</div>
          </button>
          <button onClick={() => setWeekStartDay(0)}
            className={`px-4 py-2 rounded-lg transition-all ${weekStartDay === 0 ? 'bg-primary-600 text-white ring-2 ring-primary-400' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
            <div className="font-medium">วันอาทิตย์</div>
            <div className="text-xs opacity-70">อา. จ. อ. พ. พฤ. ศ. ส.</div>
          </button>
        </div>
      </div>
      <div className="pt-4 border-t border-surface-700">
        <h3 className="text-sm font-medium text-surface-300 mb-3"><Filter size={14} className="inline mr-2" />ตัวกรอง</h3>
        <div className="grid grid-cols-3 gap-2">
          {[
            { value: 'side', label: 'ด้านข้าง', desc: 'แสดงตลอด' },
            { value: 'overlay', label: 'ทับซ้อน', desc: 'เลื่อนทับ' },
            { value: 'hidden', label: 'ซ่อน', desc: 'เปิดจากปุ่ม' },
          ].map((mode) => (
            <button key={mode.value} onClick={() => setFilterMode(mode.value as any)}
              className={`px-3 py-2 rounded-lg text-left transition-all ${filterMode === mode.value ? 'bg-primary-600 text-white ring-2 ring-primary-400' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
              <div className="font-medium">{mode.label}</div>
              <div className="text-xs opacity-70">{mode.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  const renderNavigation = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium text-surface-300 mb-3">ท็อคด้านล่าง</h3>
        <p className="text-xs text-surface-500 mb-3">เลือกวิธีแสดงเมนูนำทาง</p>
        <div className="flex gap-3">
          <button onClick={() => { setBottomDockMode('show'); setNavMode('dock') }}
            className={`flex-1 px-4 py-4 rounded-xl text-left transition-all ${bottomDockMode === 'show' ? 'bg-primary-600 text-white ring-2 ring-primary-400 shadow-lg shadow-primary-500/20' : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'}`}>
            <div className="flex items-center gap-3">
              <PanelBottom size={24} />
              <div>
                <div className="font-medium">แสดงตลอด</div>
                <div className="text-xs opacity-70">แสดงเมนูนำทางที่ด้านล่าง</div>
              </div>
            </div>
          </button>
          <button onClick={() => { setBottomDockMode('auto'); setNavMode('dock') }}
            className={`flex-1 px-4 py-4 rounded-xl text-left transition-all ${bottomDockMode === 'auto' ? 'bg-primary-600 text-white ring-2 ring-primary-400 shadow-lg shadow-primary-500/20' : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'}`}>
            <div className="flex items-center gap-3">
              <Monitor size={24} />
              <div>
                <div className="font-medium">อัตโนมัติ</div>
                <div className="text-xs opacity-70">ซ่อน/แสดงเมื่อ hover ด้านล่าง</div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  )

  const renderAccount = () => (
    <div className="space-y-6">
      {user && (
        <div>
          <h3 className="text-sm font-medium text-surface-300 mb-3">บัญชีผู้ใช้</h3>
          <div className="flex items-center gap-3 p-3 bg-surface-800 rounded-xl">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center overflow-hidden">
              {user.avatar ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" /> : <span className="text-lg font-bold text-white">{user.name.charAt(0).toUpperCase()}</span>}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-white truncate">{user.name}</div>
              <div className="text-xs text-surface-400 truncate">{user.email || `เข้าสู่ระบบด้วย ${user.provider}`}</div>
            </div>
            <button onClick={logout} className="px-3 py-1.5 bg-danger/20 hover:bg-danger/30 text-danger rounded-lg text-xs font-medium">ออกจากระบบ</button>
          </div>
        </div>
      )}

      <div>
        <h3 className="text-sm font-medium text-surface-300 mb-3"><Keyboard size={14} className="inline mr-2" />คีย์ลัด</h3>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          {[
            { keys: 'Ctrl+F', desc: 'เปิด/ปิดตัวกรอง' },
            { keys: 'Ctrl+N', desc: 'สร้างรายการใหม่' },
            { keys: 'Ctrl+D', desc: 'สลับธีม' },
            { keys: 'Escape', desc: 'ปิดหน้าต่าง' },
            { keys: '1/2/3', desc: 'มุมมองปฏิทิน' },
            { keys: 'Delete', desc: 'ลบรายการ' },
          ].map(({ keys, desc }) => (
            <div key={keys} className="flex items-center gap-2 py-1">
              <kbd className="px-1.5 py-0.5 bg-surface-700 rounded text-[10px] font-mono text-primary-300 min-w-[60px] text-center">{keys}</kbd>
              <span className="text-surface-300 text-xs">{desc}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-surface-700">
        <p className="text-xs text-surface-500 mb-3">MyDesk v1.0.0 • Personal Productivity & Family Finance</p>
        <button
          onClick={() => {
            setBottomDockMode('show'); setNavMode('dock'); setSidebarPosition('left')
            setSidebarMode('auto'); setDisplayDensity('normal'); setWeekStartDay(0)
            window.location.reload()
          }}
          className="px-4 py-2 rounded-lg bg-warning/20 text-warning hover:bg-warning/30 transition-all text-sm font-medium"
        >
          <RefreshCw size={14} className="inline mr-2" />รีเซ็ตเป็นค่าเริ่มต้น
        </button>
      </div>
    </div>
  )

  const renderTabContent = () => {
    switch (activeTab) {
      case 'appearance': return renderAppearance()
      case 'data': return renderData()
      case 'calendar': return renderCalendar()
      case 'navigation': return renderNavigation()
      case 'account': return renderAccount()
      default: return null
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 pt-6 pb-4">
        <h1 className="text-xl font-bold text-white">ตั้งค่า</h1>
      </div>

      <div className="flex flex-1 min-h-0 px-4 pb-4 gap-4">
        {/* Tab sidebar */}
        <nav className="flex flex-col gap-1 min-w-[180px] shrink-0">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-left transition-all ${
                activeTab === tab.id
                  ? 'bg-primary-600/20 text-primary-400 font-medium'
                  : 'text-surface-400 hover:bg-surface-800 hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Tab content */}
        <div className="flex-1 min-w-0 overflow-y-auto pr-2 custom-scrollbar">
          <div className="card">
            {renderTabContent()}
          </div>
        </div>
      </div>
    </div>
  )
}
