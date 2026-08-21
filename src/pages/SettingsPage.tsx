import React, { useState } from 'react'
import { Settings, Monitor, Sun, Moon, Globe, Layout, Sidebar as SidebarIcon, PanelBottom, CalendarDays, Clock, Filter, Database, Download, Upload, Keyboard, Calendar, Printer } from 'lucide-react'
import { generateICal, parseICalToRecords, countICalEvents } from '../core/utils/ical'
import { generateRecordsPrintHtml, openPrintWindow } from '../core/utils/export'
import { useRecordStore } from '../core/store/recordStore'
import { Button } from '../components/common/Button'
import { useUIStore } from '../core/store/uiStore'
import { useI18n } from '../core/utils/i18n'
import { useAuthStore } from '../core/store/authStore'

export function SettingsPage() {
  const { t, language, setLanguage } = useI18n()
  const { user, logout } = useAuthStore()
  const [dataStatus, setDataStatus] = useState<string | null>(null)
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
      // Get records from store
      const { useRecordStore } = await import('../core/store/recordStore')
      const storeRecords = useRecordStore.getState().records
      const icalContent = generateICal(storeRecords)
      // Write file via Blob + download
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
      if (count === 0) {
        setDataStatus('ไม่พบรายการในไฟล์ iCal')
        return
      }
      if (!window.confirm(`พบ ${count} รายการในไฟล์ iCal ต้องการนำเข้าหรือไม่?`)) return
      const newRecords = parseICalToRecords(result.content)
      const { useRecordStore } = await import('../core/store/recordStore')
      const { addRecord } = useRecordStore.getState()
      for (const record of newRecords) {
        await addRecord(record as any)
      }
      setDataStatus(`นำเข้าปฏิทินสำเร็จ: ${newRecords.length} รายการ`)
    } catch (error) {
      console.error('iCal import failed:', error)
      setDataStatus('นำเข้าปฏิทินไม่สำเร็จ: โปรดตรวจสอบว่าไฟล์เป็นไฟล์ iCal ที่ถูกต้อง')
    }
  }
  
  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">ตั้งค่า</h1>
        <p className="text-surface-400">ปรับแต่ง MyDesk ตามความต้องการ</p>
      </div>
      
      {/* Theme & Language */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Monitor className="text-primary-400" size={20} />
          <h2 className="text-lg font-semibold text-white">ลักษณะที่ปรากฏ</h2>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-2">ธีม</label>
            <div className="flex gap-2">
              <button 
                onClick={() => setTheme('dark')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  theme === 'dark' 
                    ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                    : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
                }`}>
                <Moon size={16} /><span>มืด</span>
              </button>
              <button 
                onClick={() => setTheme('light')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  theme === 'light' 
                    ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                    : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
                }`}>
                <Sun size={16} /><span>สว่าง</span>
              </button>
            </div>
            <p className="text-xs text-surface-500 mt-2">กด <kbd className="px-1.5 py-0.5 bg-surface-700 rounded text-[10px] font-mono">Ctrl+D</kbd> เพื่อสลับธีม</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-2">
              <Globe size={16} className="inline mr-2" />ภาษา
            </label>
            <div className="flex gap-2">
              <button 
                onClick={() => setLanguage('th')}
                className={`px-4 py-2 rounded-lg transition-all ${
                  language === 'th' ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'
                }`}>🇹🇭 ไทย</button>
              <button 
                onClick={() => setLanguage('en')}
                className={`px-4 py-2 rounded-lg transition-all ${
                  language === 'en' ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'
                }`}>🇬🇧 English</button>
            </div>
          </div>
        </div>
      </div>

      {/* Data */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Database className="text-primary-400" size={20} />
          <h2 className="text-lg font-semibold text-white">ข้อมูลและการสำรอง</h2>
        </div>
        <p className="text-sm text-surface-400 mb-4">
          ระบบสำรองฐานข้อมูลอัตโนมัติวันละครั้ง และเก็บ 14 ชุดล่าสุดไว้ในเครื่อง
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportJson} icon={<Download size={16} />}>ส่งออกทั้งหมด (JSON)</Button>
          <Button variant="secondary" onClick={exportCsv} icon={<Download size={16} />}>ส่งออกรายการ (CSV)</Button>
          <Button variant="secondary" onClick={importData} icon={<Upload size={16} />}>นำเข้าข้อมูล</Button>
        </div>
        <p className="mt-3 text-xs text-surface-500">
          JSON คืนค่าฐานข้อมูลทั้งชุด ส่วน CSV ใช้สำหรับนำเข้า/ส่งออกรายการบันทึก
        </p>

        {/* iCal section */}
        <div className="mt-4 pt-4 border-t border-surface-700">
          <div className="flex items-center gap-2 mb-3">
            <Calendar size={14} className="text-primary-400" />
            <span className="text-sm font-medium text-surface-300">ปฏิทิน (iCal / .ics)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={exportICal} icon={<Download size={16} />}>ส่งออกปฏิทิน (.ics)</Button>
            <Button variant="secondary" onClick={importICal} icon={<Upload size={16} />}>นำเข้าปฏิทิน (.ics)</Button>
          </div>
          <p className="mt-2 text-[10px] text-surface-500">
            รองรับไฟล์ .ics จาก Google Calendar, Apple Calendar, Outlook ฯลฯ
          </p>
        </div>
        {dataStatus && <p className="mt-3 text-sm text-primary-300 break-all">{dataStatus}</p>}

        {/* Print section */}
        <div className="mt-4 pt-4 border-t border-surface-700">
          <div className="flex items-center gap-2 mb-3">
            <Printer size={14} className="text-primary-400" />
            <span className="text-sm font-medium text-surface-300">พิมพ์ / PDF</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={printRecords} icon={<Printer size={16} />}>พิมพ์รายการทั้งหมด</Button>
          </div>
          <p className="mt-2 text-[10px] text-surface-500">
            เปิดหน้าต่างพิมพ์ — สามารถบันทึกเป็น PDF ได้จากหน้าต่างพิมพ์
          </p>
        </div>
      </div>
      
      {/* Calendar Settings */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <CalendarDays className="text-primary-400" size={20} />
          <h2 className="text-lg font-semibold text-white">ปฏิทิน</h2>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-2">วันเริ่มต้นสัปดาห์</label>
            <div className="flex gap-2">
              <button 
                onClick={() => setWeekStartDay(1)}
                className={`px-4 py-2 rounded-lg transition-all ${
                  weekStartDay === 1 
                    ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                    : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
                }`}>
                <div className="font-medium">วันจันทร์</div>
                <div className="text-xs opacity-70">จ. อ. พ. พฤ. ศ. ส. อา.</div>
              </button>
              <button 
                onClick={() => setWeekStartDay(0)}
                className={`px-4 py-2 rounded-lg transition-all ${
                  weekStartDay === 0 
                    ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                    : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
                }`}>
                <div className="font-medium">วันอาทิตย์</div>
                <div className="text-xs opacity-70">อา. จ. อ. พ. พฤ. ศ. ส.</div>
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Clock Settings */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Clock className="text-primary-400" size={20} />
          <h2 className="text-lg font-semibold text-white">นาฬิกา</h2>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-2">แสดงนาฬิกา</label>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowClock(true)}
                className={`px-4 py-2 rounded-lg transition-all ${
                  showClock 
                    ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                    : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
                }`}>
                <div className="font-medium">แสดง</div>
                <div className="text-xs opacity-70">แสดงวันที่และนาฬิกา</div>
              </button>
              <button 
                onClick={() => setShowClock(false)}
                className={`px-4 py-2 rounded-lg transition-all ${
                  !showClock 
                    ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                    : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
                }`}>
                <div className="font-medium">ซ่อน</div>
                <div className="text-xs opacity-70">ไม่แสดงนาฬิกา</div>
              </button>
            </div>
          </div>
          {showClock && (
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">รูปแบบเวลา</label>
              <div className="flex gap-2">
                <button 
                  onClick={() => setClockFormat('24h')}
                  className={`px-4 py-2 rounded-lg transition-all ${
                    clockFormat === '24h' 
                      ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                      : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
                  }`}>
                  <div className="font-medium">24 ชั่วโมง</div>
                  <div className="text-xs opacity-70">14:30</div>
                </button>
                <button 
                  onClick={() => setClockFormat('12h')}
                  className={`px-4 py-2 rounded-lg transition-all ${
                    clockFormat === '12h' 
                      ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                      : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
                  }`}>
                  <div className="font-medium">12 ชั่วโมง</div>
                  <div className="text-xs opacity-70">2:30 PM</div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Filter Panel Mode */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Filter size={20} className="text-primary-400" />
          <h2 className="text-lg font-semibold text-white">ตัวกรอง</h2>
        </div>
        <p className="text-sm text-surface-400 mb-3">เลือกรูปแบบการแสดงตัวกรอง</p>
        <div className="grid grid-cols-3 gap-2">
          <button 
            onClick={() => setFilterMode('side')}
            className={`px-4 py-3 rounded-lg text-left transition-all ${
              filterMode === 'side' 
                ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
            }`}>
            <div className="font-medium">ด้านข้าง</div>
            <div className="text-xs opacity-70">แสดงตลอดทางขวา</div>
          </button>
          <button 
            onClick={() => setFilterMode('overlay')}
            className={`px-4 py-3 rounded-lg text-left transition-all ${
              filterMode === 'overlay' 
                ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
            }`}>
            <div className="font-medium">ทับซ้อน</div>
            <div className="text-xs opacity-70">เลื่อนทับหน้าจอ</div>
          </button>
          <button 
            onClick={() => setFilterMode('hidden')}
            className={`px-4 py-3 rounded-lg text-left transition-all ${
              filterMode === 'hidden' 
                ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
            }`}>
            <div className="font-medium">ซ่อน</div>
            <div className="text-xs opacity-70">ซ่อนไว้เปิดจากปุ่ม</div>
          </button>
        </div>
      </div>
      
      {/* Navigation Mode */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Layout className="text-primary-400" size={20} />
          <h2 className="text-lg font-semibold text-white">โหมดนำทาง</h2>
        </div>
        <p className="text-sm text-surface-400 mb-3">เลือกวิธีนำทาง (เลือกได้เพียงอย่างเดียว)</p>
        <div className="flex gap-3">
          <button 
            onClick={() => setNavMode('sidebar')}
            className={`flex-1 px-4 py-3 rounded-lg text-left transition-all ${
              navMode === 'sidebar' 
                ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
            }`}>
            <div className="flex items-center gap-3">
              <SidebarIcon size={20} />
              <div>
                <div className="font-medium">แถบข้าง (Sidebar)</div>
                <div className="text-xs opacity-70">แสดงเมนูทางซ้ายหรือขวา</div>
              </div>
            </div>
          </button>
          <button 
            onClick={() => setNavMode('dock')}
            className={`flex-1 px-4 py-3 rounded-lg text-left transition-all ${
              navMode === 'dock' 
                ? 'bg-primary-600 text-white ring-2 ring-primary-400' 
                : 'bg-surface-700 text-surface-400 hover:text-white hover:bg-surface-600'
            }`}>
            <div className="flex items-center gap-3">
              <PanelBottom size={20} />
              <div>
                <div className="font-medium">ท็อคด้านล่าง (Dock)</div>
                <div className="text-xs opacity-70">แสดงเมนูแบบ compact ด้านล่าง</div>
              </div>
            </div>
          </button>
        </div>
      </div>
      
      {/* Sidebar Settings - only relevant when navMode is sidebar */}
      {navMode === 'sidebar' && (
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <SidebarIcon className="text-primary-400" size={20} />
            <h2 className="text-lg font-semibold text-white">แถบข้าง</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">ตำแหน่ง</label>
              <div className="flex gap-2">
                <button onClick={() => setSidebarPosition('left')}
                  className={`px-4 py-2 rounded-lg transition-all ${sidebarPosition === 'left' ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
                  ⬅️ ซ้าย
                </button>
                <button onClick={() => setSidebarPosition('right')}
                  className={`px-4 py-2 rounded-lg transition-all ${sidebarPosition === 'right' ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'}`}>
                  ➡️ ขวา
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">โหมดแสดงผล</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'auto', label: 'อัตโนมัติ', desc: 'ซ่อน/แสดงเมื่อ hover' },
                  { value: 'icons', label: 'เฉพาะไอคอน', desc: 'ย่อเหลือแค่ไอคอน' },
                  { value: 'labels', label: 'ไอคอนและชื่อ', desc: 'แสดงไอคอนและชื่อเมนู' },
                  { value: 'hidden', label: 'ซ่อน', desc: 'ซ่อนแถบข้าง' }
                ].map((mode) => (
                  <button key={mode.value} onClick={() => setSidebarMode(mode.value as any)}
                    className={`px-4 py-2 rounded-lg text-left transition-all ${
                      sidebarMode === mode.value ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'
                    }`}>
                    <div className="font-medium">{mode.label}</div>
                    <div className="text-xs opacity-70">{mode.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Dock Settings - only relevant when navMode is dock */}
      {navMode === 'dock' && (
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <PanelBottom className="text-primary-400" size={20} />
            <h2 className="text-lg font-semibold text-white">ท็อคด้านล่าง</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">โหมดแสดงผล</label>
              <div className="flex gap-2">
                {[
                  { value: 'show', label: 'แสดง始终' },
                  { value: 'auto', label: 'อัตโนมัติ', desc: 'ซ่อน/แสดงเมื่อ hover' },
                  { value: 'hide', label: 'ซ่อน' }
                ].map((mode) => (
                  <button key={mode.value} onClick={() => setBottomDockMode(mode.value as any)}
                    className={`px-4 py-2 rounded-lg text-left transition-all ${
                      bottomDockMode === mode.value ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'
                    }`}>
                    <div className="font-medium">{mode.label}</div>
                    {mode.desc && <div className="text-xs opacity-70">{mode.desc}</div>}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Display Density */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Layout className="text-primary-400" size={20} />
          <h2 className="text-lg font-semibold text-white">ความหนาแน่นแสดงผล</h2>
        </div>
        <div className="flex gap-2">
          {[
            { value: 'compact', label: 'กระชับ', desc: 'เล็กที่สุด ใช้พื้นที่เยอะ' },
            { value: 'normal', label: 'ปกติ', desc: 'ขนาดมาตรฐาน' },
            { value: 'comfortable', label: 'สะดวกสบาย', desc: 'ใหญ่ขึ้น สบายตา' }
          ].map((mode) => (
            <button key={mode.value} onClick={() => setDisplayDensity(mode.value as any)}
              className={`px-4 py-2 rounded-lg text-left transition-all ${
                displayDensity === mode.value ? 'bg-primary-600 text-white' : 'bg-surface-700 text-surface-400 hover:text-white'
              }`}>
              <div className="font-medium">{mode.label}</div>
              <div className="text-xs opacity-70">{mode.desc}</div>
            </button>
          ))}
        </div>
      </div>
      
      {/* User Profile */}
      {user && (
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center overflow-hidden">
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-lg font-bold text-white">{user.name.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-white">{user.name}</h2>
              <p className="text-sm text-surface-400">{user.email || `เข้าสู่ระบบด้วย ${user.provider}`}</p>
            </div>
            <div className="px-3 py-1 bg-primary-600/20 text-primary-400 rounded-full text-xs font-medium capitalize">
              {user.provider}
            </div>
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-surface-700">
            <div className="text-sm text-surface-400">
              เข้าร่วมเมื่อ {new Date(user.createdAt).toLocaleDateString('th-TH')}
            </div>
            <button onClick={logout}
              className="px-4 py-2 bg-danger/20 hover:bg-danger/30 text-danger rounded-lg transition-colors font-medium text-sm">
              ออกจากระบบ
            </button>
          </div>
        </div>
      )}
      
      {/* Keyboard Shortcuts Reference */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Keyboard className="text-primary-400" size={20} />
          <h2 className="text-lg font-semibold text-white">คีย์ลัด (Keyboard Shortcuts)</h2>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          {[
            { keys: 'Ctrl+F', desc: 'เปิด/ปิดตัวกรอง' },
            { keys: 'Ctrl+N', desc: 'สร้างรายการใหม่' },
            { keys: 'Ctrl+D', desc: 'สลับธีม มืด/สว่าง' },
            { keys: 'Escape', desc: 'ปิดหน้าต่าง/โมดอล' },
            { keys: '1 / 2 / 3', desc: 'สลับมุมมองปฏิทิน (เดือน/สัปดาห์/วัน)' },
            { keys: 'Delete', desc: 'ลบรายการที่เลือก' },
          ].map(({ keys, desc }) => (
            <div key={keys} className="flex items-center gap-3 py-1">
              <kbd className="px-2 py-0.5 bg-surface-700 rounded text-xs font-mono text-primary-300 min-w-[80px] text-center">
                {keys}
              </kbd>
              <span className="text-surface-300">{desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* About */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Settings className="text-primary-400" size={20} />
          <h2 className="text-lg font-semibold text-white">เกี่ยวกับ</h2>
        </div>
        <div className="space-y-2 text-surface-400">
          <p>MyDesk - Personal Productivity & Family Finance App</p>
          <p>เวอร์ชัน 1.0.0</p>
        </div>
      </div>
    </div>
  )
}
