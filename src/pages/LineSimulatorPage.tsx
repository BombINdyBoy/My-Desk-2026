// LineSimulatorPage.tsx - หน้าจำลอง LINE Chat สำหรับทดสอบ
// เปิดไว้ในหน้าต่างแยกเพื่อทดสอบการสั่งงาน

import React, { useState, useRef, useEffect } from 'react'
import { 
  Bot, Send, User, Plus, Users, Settings, 
  MessageCircle, Smile, Phone, Video, MoreVertical
} from 'lucide-react'
import { parseThaiCommand, detectCategory, getCategoryLabel } from '../core/linebot/thaiParser'
import { usePersonalAccountStore } from '../core/store/personalAccountStore'
import { useAuthStore } from '../core/store/authStore'

// ========== Types ==========
interface ChatMessage {
  id: string
  type: 'user' | 'bot'
  text: string
  timestamp: Date
  userId?: string
  userName?: string
  userAvatar?: string
}

interface FamilyMember {
  id: string
  name: string
  avatar: string
  color: string
}

// ========== Family Members (จำลอง) ==========
const FAMILY_MEMBERS: FamilyMember[] = [
  { id: 'user1', name: 'ธนวัฒน์', avatar: '👨', color: '#3b82f6' },
  { id: 'user2', name: 'ปรางฤทัย', avatar: '👩', color: '#ec4899' },
  { id: 'user3', name: 'ลูกสาว', avatar: '👧', color: '#f59e0b' },
  { id: 'user4', name: 'คุณแม่', avatar: '👵', color: '#8b5cf6' },
]

// ========== Quick Commands สำหรับครอบครัว ==========
const FAMILY_QUICK_COMMANDS = [
  // รายรับ
  { text: 'รับเงินเดือน 25000', label: '💵 เงินเดือน', category: 'income' },
  { text: 'เงินเดือนเข้า 30000', label: '💵 เงินเดือน (2)', category: 'income' },
  
  // รายจ่ายประจำวัน
  { text: 'ซื้อกาแฟ 65', label: '☕ กาแฟ', category: 'expense' },
  { text: 'กินข้าว 120', label: '🍜 ข้าว', category: 'expense' },
  { text: 'ค่าแท็กซี่ 150', label: '🚗 แท็กซี่', category: 'expense' },
  { text: 'ซื้อของ 7-Eleven 250', label: '🛒 ซื้อของ', category: 'expense' },
  
  // ค่าใช้จ่ายประจำเดือน
  { text: 'จ่ายค่าไฟ 1500', label: '💡 ค่าไฟ', category: 'expense' },
  { text: 'จ่ายค่าน้ำ 400', label: '💧 ค่าน้ำ', category: 'expense' },
  { text: 'ค่าอินเตอร์เน็ต 599', label: '📱 เน็ต', category: 'expense' },
  { text: 'จ่ายค่าบัตรเครดิต 3500', label: '💳 บัตรเครดิต', category: 'expense' },
  
  // เงินออม
  { text: 'โอนเก็บ 1000', label: '💰 โอนเก็บ', category: 'savings' },
  { text: 'เก็บเงิน 500', label: ' piggy ออม', category: 'savings' },
  
  // เป้าหมาย
  { text: 'สร้างชาเล้นจ์เก็บเงินทริป 30000 3 เดือน', label: '🎯 สร้างชาเล้นจ์', category: 'goal' },
  { text: 'เก็บเงินเข้าเป้าหมาย 1000', label: '💰 อัพเดทเป้าหมาย', category: 'goal' },
  { text: 'เหลืออีกเท่าไหร่', label: '📊 ดูความคืบหน้า', category: 'goal' },
  
  // นัดหมาย/งาน
  { text: 'นัดหมอฟันวันจันทร์ 14.00 น.', label: '📅 นัดหมาย', category: 'appointment' },
  { text: 'งาน ส่งรายงานวันศุกร์', label: '☑️ งาน', category: 'task' },
  { text: 'จด ซื้อของขวัญวันเกิดลูก', label: '📝 บันทึก', category: 'note' },
  
  // สอบถาม
  { text: 'ยอดเงิน', label: '💰 ดูยอดเงิน', category: 'balance' },
  { text: 'ประวัติ', label: '📋 ดูประวัติ', category: 'history' },
]

// ========== Main Component ==========
export function LineSimulatorPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputText, setInputText] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [currentUser, setCurrentUser] = useState<FamilyMember>(FAMILY_MEMBERS[0])
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showQuickCommands, setShowQuickCommands] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{
        id: 'welcome',
        type: 'bot',
        text: '👋 สวัสดีครับ! นี่คือ LINE Bot จำลองสำหรับทดสอบ\n\nพิมพ์คำสั่งสั้นๆ ได้เลย เช่น:\n• "ซื้อกาแฟ 65"\n• "รับเงินเดือน 25000"\n• "โอนเก็บ 1000"\n• "ยอดเงิน"\n\nหรือกดปุ่มด้านล่างเพื่อทดสอบ!',
        timestamp: new Date(),
      }])
    }
  }, [])

  // ========== Send Message ==========
  const handleSend = async (text?: string) => {
    const messageText = text || inputText
    if (!messageText.trim() || isProcessing) return

    // Add user message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      type: 'user',
      text: messageText,
      timestamp: new Date(),
      userId: currentUser.id,
      userName: currentUser.name,
      userAvatar: currentUser.avatar,
    }

    setMessages(prev => [...prev, userMessage])
    setInputText('')
    setIsProcessing(true)

    try {
      // Parse command
      const parsed = parseThaiCommand(messageText)
      const categoryResult = detectCategory(messageText)
      
      // Generate bot response
      let botResponse = generateBotResponse(parsed, categoryResult, currentUser, messageText)
      
      // Add bot message
      const botMessage: ChatMessage = {
        id: `bot-${Date.now()}`,
        type: 'bot',
        text: botResponse,
        timestamp: new Date(),
      }

      setMessages(prev => [...prev, botMessage])
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        type: 'bot',
        text: '❌ เกิดข้อผิดพลาด: ' + String(error),
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsProcessing(false)
    }
  }

  // ========== Generate Bot Response ==========
  const generateBotResponse = (parsed: any, category: any, user: FamilyMember, originalText: string): string => {
    const categoryLabel = getCategoryLabel(category.category)
    
    switch (parsed.action) {
      case 'income':
        return `✅ บันทึกรายรับเรียบร้อย!\n\n💰 +฿${(parsed.amount || 0).toLocaleString()}\n📂 ${categoryLabel}\n👤 ${user.name}\n📅 ${new Date().toLocaleDateString('th-TH')}`
        
      case 'expense':
        return `✅ บันทึกรายจ่ายเรียบร้อย!\n\n💸 -฿${(parsed.amount || 0).toLocaleString()}\n📂 ${categoryLabel}\n👤 ${user.name}\n📅 ${new Date().toLocaleDateString('th-TH')}`
        
      case 'transfer':
        return `✅ โอนเงินเรียบร้อย!\n\n🔄 ฿${(parsed.amount || 0).toLocaleString()}\n📤 ${user.name} → เงินออม\n📅 ${new Date().toLocaleDateString('th-TH')}`
        
      case 'note':
        return `✅ บันทึกโน้ตเรียบร้อย!\n\n📝 ${parsed.description || originalText}\n👤 ${user.name}\n📅 ${new Date().toLocaleDateString('th-TH')}`
        
      case 'task':
        return `✅ สร้างงานเรียบร้อย!\n\n☑️ ${parsed.description || originalText}\n👤 ${user.name}\n📅 ${new Date().toLocaleDateString('th-TH')}`
        
      case 'appointment':
        return `✅ สร้างนัดหมายเรียบร้อย!\n\n📅 ${parsed.description || originalText}\n👤 ${user.name}\n⏰ ${parsed.time || 'ไม่ระบุเวลา'}`
        
      case 'create_goal':
        return `✅ สร้างชาเล้นจ์สำเร็จ!\n\n🎯 ${parsed.goalName || 'เป้าหมายการออม'}\n💰 เป้าหมาย: ฿${(parsed.goalTarget || 0).toLocaleString()}\n📅 ระยะเวลา: ${parsed.goalDuration || 'ไม่กำหนด'}\n👥 ผู้ร่วม: ${parsed.participants?.join(', ') || 'ทุกคนในครอบครัว'}`
        
      case 'update_goal':
        return `✅ อัพเดทเป้าหมายสำเร็จ!\n\n💰 +฿${(parsed.amount || 0).toLocaleString()}\n👤 ${user.name}\n📊 ความคืบหน้า: ฿8,000/฿30,000 (27%)`
        
      case 'balance':
        return `💰 ยอดเงินคงเหลือ\n\n🏦 ธนาคารกสิกร: ฿45,000\n💵 เงินสด: ฿3,500\n💳 บัตรเครดิต: -฿12,000\n\n📊 รวม: ฿36,500`
        
      case 'history':
        return `📋 รายการล่าสุด 5 รายการ\n\n📈 23 ส.ค. เงินเดือน +฿25,000\n📉 23 ส.ค. ค่ากาแฟ -฿65\n📉 22 ส.ค. ค่าอาหาร -฿120\n🔄 22 ส.ค. โอนเก็บ -฿1,000\n📈 21 ส.ค. ค่าจ้าง +฿5,000`
        
      case 'help':
        return `🤖 วิธีสั่งงาน MyDesk Bot\n\n💰 ดูยอดเงิน: "ยอดเงิน"\n📋 ดูประวัติ: "ประวัติ"\n📈 รายรับ: "รับเงินเดือน 25000"\n📉 รายจ่าย: "ซื้อกาแฟ 65"\n🔄 โอนเงิน: "โอนเก็บ 1000"\n🎯 เป้าหมาย: "สร้างชาเล้นจ์..."`
        
      default:
        return `✅ บันทึกเรียบร้อย!\n\n📝 ${parsed.description || originalText}\n👤 ${user.name}\n📅 ${new Date().toLocaleDateString('th-TH')}`
    }
  }

  // ========== Render ==========
  return (
    <div className="h-full flex flex-col bg-surface-900">
      {/* Header - LINE Style */}
      <div className="bg-[#06C755] text-white p-3 flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            <Bot size={20} />
          </div>
          <div>
            <h1 className="text-sm font-bold">MyDesk Family Bot</h1>
            <p className="text-[10px] text-white/80">LINE Bot จำลองสำหรับทดสอบ</p>
          </div>
        </div>
        
        {/* User Selector */}
        <div className="relative z-30 shrink-0">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-1 px-2 py-1 bg-white/20 rounded-lg"
          >
            <span className="text-lg">{currentUser.avatar}</span>
            <span className="text-xs">{currentUser.name}</span>
          </button>
          
          {showUserMenu && (
            <div className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-lg z-[70] w-48 max-h-[min(22rem,calc(100vh-5rem))] overflow-y-auto overscroll-contain">
              <div className="p-2 text-xs text-gray-500 border-b">เลือกผู้ใช้:</div>
              {FAMILY_MEMBERS.map(member => (
                <button
                  key={member.id}
                  onClick={() => {
                    setCurrentUser(member)
                    setShowUserMenu(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-100 transition-colors ${
                    currentUser.id === member.id ? 'bg-green-50' : ''
                  }`}
                >
                  <span className="text-xl">{member.avatar}</span>
                  <span className="text-sm text-gray-800">{member.name}</span>
                  {currentUser.id === member.id && (
                    <span className="ml-auto text-green-500">✓</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#B2D8D8]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.type === 'bot' && (
              <div className="w-8 h-8 rounded-full bg-[#06C755] flex items-center justify-center mr-2 shrink-0">
                <Bot size={14} className="text-white" />
              </div>
            )}
            
            <div className={`max-w-[70%] ${
              msg.type === 'user'
                ? 'bg-[#06C755] text-white rounded-2xl rounded-tr-sm'
                : 'bg-white text-gray-800 rounded-2xl rounded-tl-sm'
            } px-4 py-2`}>
              {msg.type === 'user' && (
                <div className="text-[10px] text-white/70 mb-1">
                  {msg.userAvatar} {msg.userName}
                </div>
              )}
              <div className="text-sm whitespace-pre-wrap">{msg.text}</div>
              <div className={`text-[10px] mt-1 ${
                msg.type === 'user' ? 'text-white/60' : 'text-gray-400'
              }`}>
                {msg.timestamp.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            
            {msg.type === 'user' && (
              <div className="w-8 h-8 rounded-full flex items-center justify-center ml-2 shrink-0"
                   style={{ backgroundColor: currentUser.color + '30' }}>
                <span className="text-lg">{currentUser.avatar}</span>
              </div>
            )}
          </div>
        ))}
        
        {isProcessing && (
          <div className="flex justify-start">
            <div className="w-8 h-8 rounded-full bg-[#06C755] flex items-center justify-center mr-2 shrink-0">
              <Bot size={14} className="text-white" />
            </div>
            <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-2">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Commands */}
      {showQuickCommands && (
        <div className="bg-white border-t border-gray-200 p-2 max-h-40 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-500">คำสั่งด่วนสำหรับครอบครัว:</span>
            <button
              onClick={() => setShowQuickCommands(false)}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              ซ่อน
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FAMILY_QUICK_COMMANDS.map((cmd, i) => (
              <button
                key={i}
                onClick={() => handleSend(cmd.text)}
                disabled={isProcessing}
                className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-full text-xs text-gray-700 transition-colors disabled:opacity-50"
              >
                {cmd.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 p-3">
        {!showQuickCommands && (
          <button
            onClick={() => setShowQuickCommands(true)}
            className="text-xs text-[#06C755] mb-2"
          >
            แสดงคำสั่งด่วน
          </button>
        )}
        <div className="flex items-center gap-2">
          <button className="p-2 text-gray-400 hover:text-gray-600">
            <Smile size={20} />
          </button>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="พิมพ์ข้อความ..."
            className="flex-1 px-4 py-2 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-[#06C755]"
            disabled={isProcessing}
          />
          <button
            onClick={() => handleSend()}
            disabled={isProcessing || !inputText.trim()}
            className="p-2 bg-[#06C755] text-white rounded-full hover:bg-[#05B84A] disabled:opacity-50 transition-colors"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default LineSimulatorPage
