// CommandBar.tsx — Desktop Command Bar
// พิมพ์สั่งงานบรรทัดเดียว เหมือน LINE Bot บน Mobile

import React, { useState, useRef, useEffect, useMemo } from 'react'
import { parseThaiCommand, getHelpText, ParsedCommand } from '../../core/linebot/thaiParser'
import { handleBotCommand, BotResponse } from '../../core/linebot/handlers'
import { Search, Command, X, Check, AlertCircle, HelpCircle, Clock, Trash2 } from 'lucide-react'

interface CommandBarProps {
  isOpen: boolean
  onClose: () => void
}

interface CommandHistory {
  id: string
  command: string
  response: BotResponse
  timestamp: Date
}

// Command suggestions based on Thai Parser
const COMMAND_SUGGESTIONS = [
  { text: 'จด ประชุมพรุ่งนี้', icon: '📝', label: 'บันทึกโน้ต' },
  { text: 'นัดหมอฟันวันจันทร์ 14.00', icon: '📅', label: 'นัดหมาย' },
  { text: 'งาน ส่งรายงานวันศุกร์', icon: '☑️', label: 'สร้างงาน' },
  { text: 'จ่ายค่าอาหาร 150', icon: '💸', label: 'บันทึกรายจ่าย' },
  { text: 'รับเงินเดือน 25000', icon: '💰', label: 'บันทึกรายรับ' },
  { text: 'โอนจากกสิกรไปเงินสด 500', icon: '🔄', label: 'โอนเงิน' },
  { text: 'ยอดเงิน', icon: '🏦', label: 'ดูยอดเงิน' },
  { text: 'ประวัติ', icon: '📋', label: 'ดูประวัติ' },
  { text: 'สร้างชาเล้นจ์เก็บเงินทริป 30000 3 เดือน', icon: '🎯', label: 'สร้างเป้าหมาย' },
]

export function CommandBar({ isOpen, onClose }: CommandBarProps) {
  const [input, setInput] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [lastResponse, setLastResponse] = useState<BotResponse | null>(null)
  const [history, setHistory] = useState<CommandHistory[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  // Keyboard shortcut to close (Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Parse command for preview
  const parsedCommand = useMemo(() => {
    if (!input.trim()) return null
    return parseThaiCommand(input)
  }, [input])

  // Execute command
  const executeCommand = async () => {
    if (!input.trim() || isProcessing) return

    setIsProcessing(true)
    setLastResponse(null)

    try {
      const cmd = parseThaiCommand(input)
      const response = await handleBotCommand(cmd)
      
      setLastResponse(response)
      
      // Add to history
      const historyItem: CommandHistory = {
        id: Date.now().toString(),
        command: input,
        response,
        timestamp: new Date(),
      }
      setHistory(prev => [historyItem, ...prev].slice(0, 20)) // Keep last 20
      
      // Clear input on success
      if (response.success) {
        setInput('')
      }
    } catch (error) {
      setLastResponse({
        text: '❌ เกิดข้อผิดพลาด กรุณาลองใหม่',
        success: false,
      })
    } finally {
      setIsProcessing(false)
    }
  }

  // Handle suggestion click
  const handleSuggestionClick = (text: string) => {
    setInput(text)
    inputRef.current?.focus()
  }

  // Clear history
  const clearHistory = () => {
    setHistory([])
    setShowHistory(false)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh]">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Command Bar */}
      <div className="relative w-full max-w-2xl mx-4 bg-surface-800 rounded-2xl border border-surface-600 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-surface-700">
          <Command size={18} className="text-primary-400" />
          <span className="text-sm font-medium text-white">สั่งงานด่วน</span>
          <span className="text-xs text-surface-400">พิมพ์คำสั่งภาษาไทย</span>
          <button 
            onClick={onClose}
            className="ml-auto p-1 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3">
          <Search size={18} className="text-surface-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                executeCommand()
              }
            }}
            placeholder="พิมพ์คำสั่ง... เช่น จด ประชุมพรุ่งนี้, จ่ายค่าอาหาร 150"
            className="flex-1 bg-transparent text-white placeholder-surface-500 focus:outline-none"
            disabled={isProcessing}
          />
          
          {isProcessing && (
            <div className="animate-spin w-5 h-5 border-2 border-primary-400 border-t-transparent rounded-full" />
          )}
          
          <button
            onClick={executeCommand}
            disabled={!input.trim() || isProcessing}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-surface-600 disabled:cursor-not-allowed text-white rounded-xl text-sm font-medium transition-colors"
          >
            สั่งงาน
          </button>
        </div>

        {/* Command Preview */}
        {parsedCommand && (
          <div className="px-4 py-2 bg-surface-700/50 border-t border-surface-700">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-surface-400">ประเภท:</span>
              <span className="px-2 py-0.5 bg-primary-600/30 text-primary-400 rounded-full">
                {getActionLabel(parsedCommand.action)}
              </span>
              {parsedCommand.amount && (
                <>
                  <span className="text-surface-400">•</span>
                  <span className="text-green-400">฿{parsedCommand.amount.toLocaleString()}</span>
                </>
              )}
              {parsedCommand.date && (
                <>
                  <span className="text-surface-400">•</span>
                  <span className="text-blue-400">📅 {parsedCommand.date}</span>
                </>
              )}
              {parsedCommand.category && parsedCommand.category !== 'other' && (
                <>
                  <span className="text-surface-400">•</span>
                  <span className="text-purple-400">📂 {parsedCommand.category}</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Response */}
        {lastResponse && (
          <div className={`px-4 py-3 border-t ${lastResponse.success ? 'bg-green-900/20 border-green-800' : 'bg-red-900/20 border-red-800'}`}>
            <div className="flex items-start gap-2">
              {lastResponse.success ? (
                <Check size={16} className="text-green-400 mt-0.5 shrink-0" />
              ) : (
                <AlertCircle size={16} className="text-red-400 mt-0.5 shrink-0" />
              )}
              <pre className="text-sm text-white whitespace-pre-wrap font-sans">{lastResponse.text}</pre>
            </div>
          </div>
        )}

        {/* Suggestions */}
        {!input && !lastResponse && (
          <div className="px-4 py-3 border-t border-surface-700">
            <div className="flex items-center gap-2 mb-2">
              <HelpCircle size={14} className="text-surface-400" />
              <span className="text-xs text-surface-400">ตัวอย่างคำสั่ง</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {COMMAND_SUGGESTIONS.slice(0, 6).map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(suggestion.text)}
                  className="flex items-center gap-2 px-3 py-2 bg-surface-700 hover:bg-surface-600 rounded-xl text-left transition-colors"
                >
                  <span className="text-lg">{suggestion.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs text-white truncate">{suggestion.label}</div>
                    <div className="text-[10px] text-surface-400 truncate">{suggestion.text}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* History Toggle */}
        <div className="px-4 py-2 border-t border-surface-700 flex items-center justify-between">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-2 text-xs text-surface-400 hover:text-white transition-colors"
          >
            <Clock size={12} />
            <span>ประวัติคำสั่ง ({history.length})</span>
          </button>
          
          {history.length > 0 && (
            <button
              onClick={clearHistory}
              className="flex items-center gap-1 text-xs text-surface-400 hover:text-red-400 transition-colors"
            >
              <Trash2 size={12} />
              <span>ล้างประวัติ</span>
            </button>
          )}
        </div>

        {/* History List */}
        {showHistory && history.length > 0 && (
          <div className="max-h-48 overflow-y-auto border-t border-surface-700">
            {history.map((item) => (
              <div
                key={item.id}
                className="px-4 py-2 hover:bg-surface-700 cursor-pointer border-b border-surface-800 last:border-0"
                onClick={() => setInput(item.command)}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white">{item.command}</span>
                  <span className="text-[10px] text-surface-500">
                    {item.timestamp.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className={`text-xs mt-1 ${item.response.success ? 'text-green-400' : 'text-red-400'}`}>
                  {item.response.text.split('\n')[0]}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Keyboard Shortcuts */}
        <div className="px-4 py-2 border-t border-surface-700 flex items-center gap-4 text-[10px] text-surface-500">
          <span><kbd className="px-1.5 py-0.5 bg-surface-700 rounded">Enter</kbd> สั่งงาน</span>
          <span><kbd className="px-1.5 py-0.5 bg-surface-700 rounded">Esc</kbd> ปิด</span>
          <span><kbd className="px-1.5 py-0.5 bg-surface-700 rounded">Ctrl+K</kbd> เปิด/ปิด</span>
        </div>
      </div>
    </div>
  )
}

// Helper: Get action label in Thai
function getActionLabel(action: ParsedCommand['action']): string {
  const labels: Record<string, string> = {
    income: '📈 รายรับ',
    expense: '📉 รายจ่าย',
    transfer: '🔄 โอนเงิน',
    balance: '💰 ดูยอดเงิน',
    history: '📋 ประวัติ',
    help: '❓ ช่วยเหลือ',
    goal: '🎯 เป้าหมาย',
    create_goal: '🎯 สร้างเป้าหมาย',
    update_goal: '🎯 อัพเดทเป้าหมาย',
    note: '📝 บันทึก',
    appointment: '📅 นัดหมาย',
    task: '☑️ งาน',
    account_list: '🏦 บัญชีทั้งหมด',
    account_info: '🏦 ข้อมูลบัญชี',
    receipt: '📸 สลิป',
    unknown: '❓ ไม่ทราบ',
  }
  return labels[action] || '❓ ไม่ทราบ'
}

export default CommandBar
