import React, { useState, useEffect } from 'react'
import {
  Bot, Send, Key, Globe, Play, Check, X, Copy, ExternalLink,
  MessageCircle, Volume2, Settings, Zap
} from 'lucide-react'
import {
  getLineBotConfig, saveLineBotConfig, simulateLineMessage,
  getWebhookInstructions, LineBotConfig
} from '../core/linebot/lineBot'
import { parseThaiCommand, getHelpText, detectCategory, getCategoryLabel } from '../core/linebot/thaiParser'

// Example commands
const EXAMPLE_COMMANDS = [
  { text: 'รับเงินเดือน 25000', desc: 'รายรับ', icon: '📈', color: 'green' },
  { text: 'ซื้อกาแฟ 65', desc: 'รายจ่าย', icon: '☕', color: 'red' },
  { text: 'จ่ายค่าไฟ 1500', desc: 'ค่าสาธารณูปโภค', icon: '🏠', color: 'orange' },
  { text: 'โอนเก็บ 1000', desc: 'โอนเงินออม', icon: '💰', color: 'blue' },
  { text: 'เก็บเงิน 500', desc: 'บันทึกเงินออม', icon: ' piggy', color: 'purple' },
  { text: 'ยอดเงิน', desc: 'ดูยอดคงเหลือ', icon: '💵', color: 'amber' },
  { text: 'สร้างชาเล้นจ์เก็บเงินทริป 30000 3 เดือน', desc: 'สร้างเป้าหมาย', icon: '🎯', color: 'cyan' },
  { text: 'นัดหมอฟันวันจันทร์ 14.00 น.', desc: 'นัดหมาย', icon: '📅', color: 'pink' },
  { text: 'งาน ส่งรายงานวันศุกร์', desc: 'สร้างงาน', icon: '☑️', color: 'green' },
]

export function LineBotPage() {
  const [config, setConfig] = useState<LineBotConfig>(getLineBotConfig())
  const [testInput, setTestInput] = useState('')
  const [testResult, setTestResult] = useState<string | null>(null)
  const [testSuccess, setTestSuccess] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [activeTab, setActiveTab] = useState<'settings' | 'test' | 'guide'>('test')
  const [parsedInfo, setParsedInfo] = useState<any>(null)

  const handleSaveConfig = () => {
    saveLineBotConfig(config)
  }

  const handleTestCommand = async (text?: string) => {
    const input = text || testInput
    if (!input.trim()) return

    setIsProcessing(true)
    setTestResult(null)
    setParsedInfo(null)

    try {
      // Parse the command
      const parsed = parseThaiCommand(input)
      
      // Detect category
      const categoryResult = detectCategory(input)
      
      // Set parsed info for display
      setParsedInfo({
        ...parsed,
        categoryDetected: categoryResult.category,
        categoryLabel: getCategoryLabel(categoryResult.category),
        categoryConfidence: categoryResult.confidence,
      })
      
      // Execute the command
      const result = await simulateLineMessage(input)
      setTestResult(result.text)
      setTestSuccess(result.success)
    } catch (err) {
      setTestResult('❌ เกิดข้อผิดพลาด: ' + String(err))
      setTestSuccess(false)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-4 gap-4">
      {/* Header */}
      <div className="shrink-0 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
          <Bot size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white">MyDesk LINE Bot</h1>
          <p className="text-xs text-surface-400">สั่งงานด้วยข้อความหรือเสียงภาษาไทย</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="shrink-0 flex gap-1 bg-surface-800/60 rounded-xl p-1">
        {[
          { key: 'test' as const, label: 'ทดสอบ', icon: <Play size={12} /> },
          { key: 'settings' as const, label: 'ตั้งค่า', icon: <Settings size={12} /> },
          { key: 'guide' as const, label: 'คู่มือ', icon: <MessageCircle size={12} /> },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-primary-600/30 text-primary-400'
                : 'text-surface-400 hover:text-white'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Test Tab */}
      {activeTab === 'test' && (
        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          {/* Quick Commands */}
          <div className="shrink-0">
            <p className="text-xs text-surface-400 mb-2">ทดลองพิมพ์คำสั่ง:</p>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLE_COMMANDS.map((cmd, i) => (
                <button
                  key={i}
                  onClick={() => { setTestInput(cmd.text); handleTestCommand(cmd.text) }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-surface-800/60 hover:bg-surface-700 border border-surface-600 rounded-lg text-[10px] text-surface-300 hover:text-white transition-all"
                >
                  <span>{cmd.icon}</span>
                  <span>{cmd.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <div className="shrink-0 flex gap-2">
            <input
              type="text"
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleTestCommand()}
              placeholder="พิมพ์คำสั่ง เช่น รับเงินเดือน 25000"
              className="flex-1 px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
            />
            <button
              onClick={() => handleTestCommand()}
              disabled={isProcessing || !testInput.trim()}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-all flex items-center gap-1.5"
            >
              <Send size={14} /> ส่ง
            </button>
          </div>

          {/* Parsed Info */}
          {parsedInfo && (
            <div className="shrink-0 bg-surface-800/60 rounded-xl border border-surface-700 p-3">
              <p className="text-[10px] text-surface-400 mb-2">🔍 ระบบทราบ:</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-surface-700/50 rounded-lg p-2">
                  <div className="text-[10px] text-surface-500">ประเภท</div>
                  <div className="text-xs font-medium text-white">
                    {parsedInfo.action === 'income' ? '📈 รายรับ' :
                     parsedInfo.action === 'expense' ? '📉 รายจ่าย' :
                     parsedInfo.action === 'transfer' ? '🔄 โอนเงิน' :
                     parsedInfo.action === 'note' ? '📝 โน๊ต' :
                     parsedInfo.action === 'task' ? '☑️ งาน' :
                     parsedInfo.action === 'appointment' ? '📅 นัดหมาย' :
                     parsedInfo.action === 'create_goal' ? '🎯 สร้างเป้าหมาย' :
                     parsedInfo.action === 'update_goal' ? '💰 อัพเดทเป้าหมาย' :
                     parsedInfo.action === 'balance' ? '💵 ดูยอดเงิน' :
                     parsedInfo.action === 'history' ? '📋 ดูประวัติ' :
                     parsedInfo.action === 'help' ? '❓ ช่วยเหลือ' : '❓ ไม่ทราบ'}
                  </div>
                </div>
                <div className="bg-surface-700/50 rounded-lg p-2">
                  <div className="text-[10px] text-surface-500">หมวดหมู่</div>
                  <div className="text-xs font-medium text-white">
                    {parsedInfo.categoryLabel}
                  </div>
                </div>
                {parsedInfo.amount && (
                  <div className="bg-surface-700/50 rounded-lg p-2">
                    <div className="text-[10px] text-surface-500">จำนวนเงิน</div>
                    <div className="text-xs font-bold text-white">฿{parsedInfo.amount.toLocaleString()}</div>
                  </div>
                )}
                <div className="bg-surface-700/50 rounded-lg p-2">
                  <div className="text-[10px] text-surface-500">ความมั่นใจ</div>
                  <div className="text-xs font-medium text-white">
                    {Math.round(parsedInfo.confidence * 100)}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Result */}
          {testResult && (
            <div className="flex-1 overflow-y-auto">
              <div className={`p-4 rounded-xl border ${testSuccess ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                <div className="flex items-center gap-2 mb-2">
                  {testSuccess ? <Check size={14} className="text-green-400" /> : <X size={14} className="text-red-400" />}
                  <span className={`text-xs font-medium ${testSuccess ? 'text-green-400' : 'text-red-400'}`}>
                    {testSuccess ? '✅ สำเร็จ' : '❌ ไม่สำเร็จ'}
                  </span>
                </div>
                <pre className="text-sm text-white whitespace-pre-wrap font-sans">{testResult}</pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="flex-1 overflow-y-auto space-y-4">
          <div className="bg-surface-900/80 rounded-2xl border border-surface-700/50 p-4 space-y-3">
            <h3 className="text-sm font-medium text-white flex items-center gap-2">
              <Key size={14} className="text-primary-400" /> LINE API Credentials
            </h3>

            <div>
              <label className="text-xs text-surface-400 mb-1 block">Channel Access Token</label>
              <input
                type="password"
                value={config.channelAccessToken}
                onChange={(e) => setConfig({ ...config, channelAccessToken: e.target.value })}
                className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
                placeholder="XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
              />
            </div>

            <div>
              <label className="text-xs text-surface-400 mb-1 block">Channel Secret</label>
              <input
                type="password"
                value={config.channelSecret}
                onChange={(e) => setConfig({ ...config, channelSecret: e.target.value })}
                className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
                placeholder="XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
              />
            </div>

            <div>
              <label className="text-xs text-surface-400 mb-1 block">Webhook URL</label>
              <input
                type="text"
                value={config.webhookUrl}
                onChange={(e) => setConfig({ ...config, webhookUrl: e.target.value })}
                className="w-full px-3 py-2 bg-surface-800 border border-surface-600 rounded-xl text-white text-sm focus:outline-none focus:border-primary-500"
                placeholder="https://your-ngrok-url/webhook"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setConfig({ ...config, isEnabled: !config.isEnabled })}
                className={`relative w-10 h-5 rounded-full transition-all ${config.isEnabled ? 'bg-primary-600' : 'bg-surface-600'}`}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${config.isEnabled ? 'left-5.5' : 'left-0.5'}`} />
              </button>
              <span className="text-xs text-surface-300">{config.isEnabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}</span>
            </div>

            <button
              onClick={handleSaveConfig}
              className="w-full py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-sm font-medium transition-all"
            >
              บันทึกการตั้งค่า
            </button>
          </div>

          {/* Quick Test */}
          <div className="bg-surface-900/80 rounded-2xl border border-surface-700/50 p-4">
            <h3 className="text-sm font-medium text-white flex items-center gap-2 mb-3">
              <Zap size={14} className="text-amber-400" /> ทดสอบด่วน
            </h3>
            <p className="text-xs text-surface-400 mb-2">จำลองข้อความจาก LINE โดยไม่ต้องตั้งค่า webhook</p>
            <button
              onClick={() => simulateLineMessage('รับเงินเดือน 25000').then(r => alert(r.text))}
              className="w-full py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 rounded-xl text-xs font-medium transition-all border border-amber-500/30"
            >
              ทดสอบ: รับเงินเดือน 25,000
            </button>
          </div>
        </div>
      )}

      {/* Guide Tab */}
      {activeTab === 'guide' && (
        <div className="flex-1 overflow-y-auto space-y-4">
          <div className="bg-surface-900/80 rounded-2xl border border-surface-700/50 p-4">
            <h3 className="text-sm font-medium text-white mb-3">📖 วิธีสั่งงาน</h3>
            <pre className="text-xs text-surface-300 whitespace-pre-wrap font-sans leading-relaxed">{getHelpText()}</pre>
          </div>

          <div className="bg-surface-900/80 rounded-2xl border border-surface-700/50 p-4">
            <h3 className="text-sm font-medium text-white mb-3">🔗 วิธีตั้งค่า Webhook</h3>
            <pre className="text-xs text-surface-300 whitespace-pre-wrap font-sans leading-relaxed">{getWebhookInstructions(3000)}</pre>
          </div>

          <div className="bg-surface-900/80 rounded-2xl border border-surface-700/50 p-4">
            <h3 className="text-sm font-medium text-white mb-3">🎤 รองรับเสียง</h3>
            <p className="text-xs text-surface-400 leading-relaxed">
              LINE Bot รองรับข้อความจาก voice input ของ LINE โดยระบบจะแปลงเสียงเป็นข้อความภาษาไทย
              แล้วประมวลผลคำสั่งเหมือนการพิมพ์ปกติ
            </p>
            <div className="mt-3 p-3 bg-surface-800/60 rounded-xl">
              <p className="text-xs text-surface-400 mb-1">ตัวอย่างเสียง:</p>
              <p className="text-sm text-white">🎤 "จ่ายค่ากาแฟหกสิบห้าบาท"</p>
              <p className="text-xs text-surface-400 mt-1">→ บันทึกรายจ่าย ฿65 (ค่ากาแฟ)</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
