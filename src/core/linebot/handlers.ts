// LINE Bot Command Handlers
// Executes parsed commands against the personal account store

import { ParsedCommand, getHelpText } from './thaiParser'
import { usePersonalAccountStore } from '../store/personalAccountStore'
import { useAuthStore } from '../store/authStore'

export interface BotResponse {
  text: string
  success: boolean
  data?: any
}

// Format currency in Thai
function fmt(amount: number): string {
  return new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB', minimumFractionDigits: 0 }).format(amount)
}

// Find the best matching sub-account
function findSubAccount(nameHint: string | undefined, allSubs: any[]): any | undefined {
  if (!nameHint || allSubs.length === 0) return allSubs[0] // default to first
  const lower = nameHint.toLowerCase()
  return allSubs.find(s =>
    s.name.toLowerCase().includes(lower) ||
    s.bankName?.toLowerCase().includes(lower) ||
    s.bankId?.toLowerCase().includes(lower)
  ) || allSubs[0]
}

// Handle income command
async function handleIncome(cmd: ParsedCommand): Promise<BotResponse> {
  const { addTransaction } = usePersonalAccountStore.getState()
  const { accounts, subAccounts } = usePersonalAccountStore.getState()
  const { user } = useAuthStore.getState()

  if (!cmd.amount || cmd.amount <= 0) {
    return { text: '⚠️ กรุณาระบุจำนวนเงิน เช่น "รับเงินเดือน 25000"', success: false }
  }

  const account = accounts[0]
  if (!account) {
    return { text: '❌ ไม่พบบัญชีส่วนตัว — กรุณาสร้างบัญชีในแอปก่อน', success: false }
  }

  const subs = subAccounts.filter(s => s.personalAccountId === account.id)
  const targetSub = findSubAccount(cmd.accountName, subs)

  await addTransaction({
    personalAccountId: account.id,
    subAccountId: targetSub?.id,
    type: 'income',
    amount: cmd.amount,
    description: cmd.description || 'รายรับ',
    category: 'linebot',
    date: cmd.date ? new Date(cmd.date).toISOString() : new Date().toISOString(),
    createdBy: user?.name || 'LINE Bot',
  })

  return {
    text: `✅ บันทึกรายรับเรียบร้อย\n💰 ${fmt(cmd.amount)}${cmd.description ? '\n📝 ' + cmd.description : ''}${targetSub ? '\n🏦 ' + targetSub.name : ''}`,
    success: true,
  }
}

// Handle expense command (with smart category)
async function handleExpense(cmd: ParsedCommand): Promise<BotResponse> {
  const { addTransaction } = usePersonalAccountStore.getState()
  const { accounts, subAccounts } = usePersonalAccountStore.getState()
  const { user } = useAuthStore.getState()

  if (!cmd.amount || cmd.amount <= 0) {
    return { text: '⚠️ กรุณาระบุจำนวนเงิน เช่น "จ่ายค่าอาหาร 150"', success: false }
  }

  const account = accounts[0]
  if (!account) {
    return { text: '❌ ไม่พบบัญชีส่วนตัว — กรุณาสร้างบัญชีในแอปก่อน', success: false }
  }

  const subs = subAccounts.filter(s => s.personalAccountId === account.id)
  const targetSub = findSubAccount(cmd.accountName, subs)

  // Use smart category if available
  const category = cmd.category || 'other'
  const { getCategoryLabel } = await import('./thaiParser')
  const categoryLabel = getCategoryLabel(category)

  await addTransaction({
    personalAccountId: account.id,
    subAccountId: targetSub?.id,
    type: 'expense',
    amount: cmd.amount,
    description: cmd.description || 'รายจ่าย',
    category: category,
    date: cmd.date ? new Date(cmd.date).toISOString() : new Date().toISOString(),
    createdBy: user?.name || 'LINE Bot',
  })

  return {
    text: `✅ บันทึกรายจ่ายเรียบร้อย\n💸 ${fmt(cmd.amount)}\n📂 ${categoryLabel}${cmd.description ? '\n📝 ' + cmd.description : ''}${targetSub ? '\n🏦 ' + targetSub.name : ''}`,
    success: true,
  }
}

// Handle transfer command
async function handleTransfer(cmd: ParsedCommand): Promise<BotResponse> {
  const { addTransaction } = usePersonalAccountStore.getState()
  const { accounts, subAccounts } = usePersonalAccountStore.getState()
  const { user } = useAuthStore.getState()

  if (!cmd.amount || cmd.amount <= 0) {
    return { text: '⚠️ กรุณาระบุจำนวนเงิน เช่น "โอนจากกสิกรไปเงินสด 500"', success: false }
  }

  const account = accounts[0]
  if (!account) {
    return { text: '❌ ไม่พบบัญชีส่วนตัว — กรุณาสร้างบัญชีในแอปก่อน', success: false }
  }

  const subs = subAccounts.filter(s => s.personalAccountId === account.id)
  if (subs.length < 2) {
    return { text: '⚠️ ต้องมีบัญชีย่อยอย่างน้อย 2 บัญชีสำหรับการโอน', success: false }
  }

  const fromSub = findSubAccount(cmd.accountName, subs)
  const toSub = cmd.toAccountName
    ? findSubAccount(cmd.toAccountName, subs.filter(s => s.id !== fromSub?.id))
    : subs.find(s => s.id !== fromSub?.id)

  if (!fromSub || !toSub) {
    return { text: '❌ ไม่พบบัญชีต้นทางหรือปลายทาง', success: false }
  }

  const now = new Date().toISOString()

  // Deduct from source
  await addTransaction({
    personalAccountId: account.id,
    subAccountId: fromSub.id,
    type: 'expense',
    amount: cmd.amount,
    description: `โอนไป ${toSub.name}`,
    category: 'transfer',
    date: now,
    createdBy: user?.name || 'LINE Bot',
  })

  // Add to target
  await addTransaction({
    personalAccountId: account.id,
    subAccountId: toSub.id,
    type: 'income',
    amount: cmd.amount,
    description: `โอนจาก ${fromSub.name}`,
    category: 'transfer',
    date: now,
    createdBy: user?.name || 'LINE Bot',
  })

  return {
    text: `✅ โอนเงินเรียบร้อย\n💸 ${fmt(cmd.amount)}\n📤 ${fromSub.name} → 📥 ${toSub.name}`,
    success: true,
  }
}

// Handle balance check
async function handleBalance(cmd: ParsedCommand): Promise<BotResponse> {
  const { accounts, subAccounts } = usePersonalAccountStore.getState()

  const account = accounts[0]
  if (!account) {
    return { text: '❌ ไม่พบบัญชีส่วนตัว — กรุณาสร้างบัญชีในแอปก่อน', success: false }
  }

  const subs = subAccounts.filter(s => s.personalAccountId === account.id)
  const totalBalance = subs.reduce((sum, s) => sum + s.balance, 0)

  let text = `💰 **ยอดเงินคงเหลือ**\n\n`
  text += `📊 ยอดรวม: ${fmt(totalBalance)}\n\n`

  if (subs.length === 0) {
    text += `ยังไม่มีบัญชีย่อย`
  } else {
    for (const sub of subs) {
      const icon = sub.bankId ? '🏦' : sub.type === 'cash' ? '💵' : sub.type === 'credit_card' ? '💳' : '📱'
      text += `${icon} ${sub.name}: ${fmt(sub.balance)}\n`
    }
  }

  return { text, success: true }
}

// Handle history check
async function handleHistory(cmd: ParsedCommand): Promise<BotResponse> {
  const { accounts, transactions, subAccounts } = usePersonalAccountStore.getState()

  const account = accounts[0]
  if (!account) {
    return { text: '❌ ไม่พบบัญชีส่วนตัว', success: false }
  }

  const accountTx = transactions
    .filter(t => t.personalAccountId === account.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5)

  if (accountTx.length === 0) {
    return { text: '📋 ยังไม่มีรายการธุรกรรม', success: true }
  }

  let text = `📋 **รายการล่าสุด 5 รายการ**\n\n`
  for (const tx of accountTx) {
    const icon = tx.type === 'income' ? '📈' : tx.type === 'expense' ? '📉' : '🔄'
    const sign = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''
    const sub = tx.subAccountId ? subAccounts.find(s => s.id === tx.subAccountId) : null
    const date = new Date(tx.date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
    text += `${icon} ${date} ${tx.description || '-'} ${sign}${fmt(tx.amount)}${sub ? ' (' + sub.name + ')' : ''}\n`
  }

  return { text, success: true }
}

// Handle note command
async function handleNote(cmd: ParsedCommand): Promise<BotResponse> {
  const { addTransaction } = usePersonalAccountStore.getState()
  const { accounts } = usePersonalAccountStore.getState()
  const { user } = useAuthStore.getState()

  const account = accounts[0]
  if (!account) {
    return { text: '❌ ไม่พบบัญชีส่วนตัว — กรุณาสร้างบัญชีในแอปก่อน', success: false }
  }

  const noteText = cmd.description || cmd.rawText
  if (!noteText || noteText.length < 2) {
    return { text: '⚠️ กรุณาพิมพ์โน้ต เช่น "จด ประชุมพรุ่งนี้"', success: false }
  }

  await addTransaction({
    personalAccountId: account.id,
    subAccountId: undefined,
    type: 'note',
    amount: 0,
    description: noteText,
    category: 'note',
    date: cmd.date ? new Date(cmd.date).toISOString() : new Date().toISOString(),
    createdBy: user?.name || 'LINE Bot',
  })

  return {
    text: `✅ บันทึกโน้ตเรียบร้อย\n📝 ${noteText}${cmd.date ? '\n📅 ' + cmd.date : ''}`,
    success: true,
  }
}

// Handle appointment command
async function handleAppointment(cmd: ParsedCommand): Promise<BotResponse> {
  const { addTransaction } = usePersonalAccountStore.getState()
  const { accounts } = usePersonalAccountStore.getState()
  const { user } = useAuthStore.getState()

  const account = accounts[0]
  if (!account) {
    return { text: '❌ ไม่พบบัญชีส่วนตัว — กรุณาสร้างบัญชีในแอปก่อน', success: false }
  }

  const appointText = cmd.description || cmd.rawText
  if (!appointText || appointText.length < 2) {
    return { text: '⚠️ กรุณาระบุนัดหมาย เช่น "นัดหมอฟันวันจันทร์ 14.00 น."', success: false }
  }

  const dateStr = cmd.date || new Date().toISOString().split('T')[0]
  const timeStr = cmd.time || '09:00'

  await addTransaction({
    personalAccountId: account.id,
    subAccountId: undefined,
    type: 'appointment',
    amount: 0,
    description: `${appointText} ${timeStr} น.`,
    category: 'appointment',
    date: new Date(dateStr).toISOString(),
    createdBy: user?.name || 'LINE Bot',
  })

  return {
    text: `✅ นัดหมายเรียบร้อย\n📅 ${appointText}\n🕐 ${timeStr} น.\n📆 ${dateStr}`,
    success: true,
  }
}

// Handle task command
async function handleTask(cmd: ParsedCommand): Promise<BotResponse> {
  const { addTransaction } = usePersonalAccountStore.getState()
  const { accounts } = usePersonalAccountStore.getState()
  const { user } = useAuthStore.getState()

  const account = accounts[0]
  if (!account) {
    return { text: '❌ ไม่พบบัญชีส่วนตัว — กรุณาสร้างบัญชีในแอปก่อน', success: false }
  }

  const taskText = cmd.description || cmd.rawText
  if (!taskText || taskText.length < 2) {
    return { text: '⚠️ กรุณาระบุงาน เช่น "งาน ส่งรายงานวันศุกร์"', success: false }
  }

  await addTransaction({
    personalAccountId: account.id,
    subAccountId: undefined,
    type: 'task',
    amount: 0,
    description: taskText,
    category: 'task',
    date: cmd.date ? new Date(cmd.date).toISOString() : new Date().toISOString(),
    createdBy: user?.name || 'LINE Bot',
  })

  return {
    text: `✅ บันทึกงานเรียบร้อย\n☑️ ${taskText}${cmd.date ? '\n📅 ' + cmd.date : ''}`,
    success: true,
  }
}

// Handle account list command
async function handleAccountList(): Promise<BotResponse> {
  const { accounts, subAccounts } = usePersonalAccountStore.getState()

  if (accounts.length === 0) {
    return { text: '❌ ยังไม่มีบัญชี — กรุณาสร้างบัญชีในแอปก่อน', success: false }
  }

  let text = `🏦 **บัญชีทั้งหมด**\n\n`
  for (const account of accounts) {
    const subs = subAccounts.filter(s => s.personalAccountId === account.id)
    const totalBalance = subs.reduce((sum, s) => sum + s.balance, 0)
    text += `${account.category === 'personal' ? '👤' : account.category === 'joint' ? '🤝' : '🎯'} ${account.name}\n`
    text += `   💰 ยอดรวม: ${fmt(totalBalance)}\n`
    for (const sub of subs) {
      const icon = sub.type === 'bank' ? '🏦' : sub.type === 'cash' ? '💵' : sub.type === 'credit_card' ? '💳' : sub.type === 'crypto' ? '₿' : '📱'
      text += `   ${icon} ${sub.name}: ${fmt(sub.balance)}\n`
    }
    text += `\n`
  }

  return { text, success: true }
}

// Handle account info command
async function handleAccountInfo(cmd: ParsedCommand): Promise<BotResponse> {
  const { accounts, subAccounts } = usePersonalAccountStore.getState()

  const subs = cmd.accountName ? findSubAccount(cmd.accountName, subAccounts) : subAccounts[0]
  if (!subs) {
    return { text: '❌ ไม่พบบัญชีที่ระบุ', success: false }
  }

  const icon = subs.type === 'bank' ? '🏦' : subs.type === 'cash' ? '💵' : subs.type === 'credit_card' ? '💳' : subs.type === 'crypto' ? '₿' : '📱'
  let text = `${icon} **${subs.name}**\n\n`
  text += `💰 ยอดเงิน: ${fmt(subs.balance)}\n`
  if (subs.bankName) text += `🏦 ธนาคาร: ${subs.bankName}\n`
  if (subs.accountNumber) text += `🔢 เลขบัญชี: ${subs.accountNumber}\n`
  if (subs.type === 'credit_card' && subs.creditLimit) {
    text += `💳 วงเงิน: ${fmt(subs.creditLimit)}\n`
    text += `📊 ใช้ไป: ${fmt(subs.creditLimit - subs.balance)} / ${fmt(subs.creditLimit)}\n`
  }
  if (subs.currency && subs.currency !== 'THB') {
    text += `💱 สกุลเงิน: ${subs.currency}\n`
  }

  return { text, success: true }
}

// Handle create goal/challenge
async function handleCreateGoal(cmd: ParsedCommand): Promise<BotResponse> {
  const { useRecordStore } = await import('../store/recordStore')
  const { addRecord } = useRecordStore.getState()
  const { user } = useAuthStore.getState()

  if (!cmd.goalTarget || cmd.goalTarget <= 0) {
    return { text: '⚠️ กรุณาระบุเป้าหมาย เช่น "สร้างชาเล้นจ์เก็บเงินทริป 30000 3 เดือน"', success: false }
  }

  const goalName = cmd.goalName || 'เป้าหมายการออม'
  const startDate = new Date().toISOString().split('T')[0]
  
  // Calculate end date from duration
  let endDate = startDate
  if (cmd.goalDuration) {
    const match = cmd.goalDuration.match(/(\d+)\s*(เดือน|วัน|สัปดาห์)/)
    if (match) {
      const num = parseInt(match[1])
      const unit = match[2]
      const d = new Date()
      if (unit === 'เดือน') d.setMonth(d.getMonth() + num)
      else if (unit === 'วัน') d.setDate(d.getDate() + num)
      else if (unit === 'สัปดาห์') d.setDate(d.getDate() + (num * 7))
      endDate = d.toISOString().split('T')[0]
    }
  }

  // Create the goal record
  await addRecord({
    title: `🎯 ${goalName}`,
    description: `เป้าหมาย: ${fmt(cmd.goalTarget)}`,
    category: 'finance',
    amount: cmd.goalTarget,
    financeType: 'income',
    startDate: startDate,
    endDate: endDate,
    createdBy: user?.name || 'LINE Bot',
    content: cmd.participants ? `ผู้ร่วมชาเล้นจ์: ${cmd.participants.join(', ')}` : undefined,
  })

  let response = `✅ สร้างชาเล้นจ์สำเร็จ!\n\n`
  response += `🎯 **${goalName}**\n`
  response += `💰 เป้าหมาย: ${fmt(cmd.goalTarget)}\n`
  response += `📅 ระยะเวลา: ${cmd.goalDuration || 'ไม่กำหนด'}\n`
  if (cmd.participants && cmd.participants.length > 0) {
    response += `👥 ผู้ร่วมชาเล้นจ์: ${cmd.participants.join(', ')}\n`
  }
  response += `\n💡 พิมพ์ "เก็บเงิน [จำนวน]" เพื่ออัพเดท!`

  return { text: response, success: true }
}

// Handle update goal (add money to goal)
async function handleUpdateGoal(cmd: ParsedCommand): Promise<BotResponse> {
  const { useRecordStore: useRecordStoreGoal } = await import('../store/recordStore')
  const { records } = useRecordStoreGoal.getState()
  const { user } = useAuthStore.getState()

  if (!cmd.amount || cmd.amount <= 0) {
    return { text: '⚠️ กรุณาระบุจำนวนเงิน เช่น "เก็บเงิน 1000"', success: false }
  }

  // Find the most recent goal
  const goals = records.filter(r => r.title?.includes('🎯'))
  if (goals.length === 0) {
    return { text: '❌ ไม่พบชาเล้นจ์ — พิมพ์ "สร้างชาเล้นจ์..." เพื่อสร้างใหม่', success: false }
  }

  const latestGoal = goals[goals.length - 1]
  const target = latestGoal.amount || 0
  const current = latestGoal.progress || 0
  const newTotal = current + cmd.amount
  const percentage = Math.min(100, Math.round((newTotal / target) * 100))

  // Update the goal progress
  const { updateRecord } = useRecordStoreGoal.getState()
  await updateRecord(latestGoal.id, {
    progress: newTotal,
    isCompleted: newTotal >= target,
  })

  let response = `✅ บันทึกสำเร็จ!\n\n`
  response += `🎯 **${latestGoal.title}**\n`
  response += `💰 +${fmt(cmd.amount)} (${user?.name || 'ไม่ระบุ'})\n`
  response += `📊 ความคืบหน้า: ${fmt(newTotal)}/${fmt(target)} (${percentage}%)\n`
  
  if (newTotal >= target) {
    response += `\n🎉 **ยินดีด้วย! บรรลุเป้าหมายแล้ว!**`
  } else {
    response += `💰 เหลืออีก: ${fmt(target - newTotal)}`
  }

  return { text: response, success: true }
}

// Main handler
export async function handleBotCommand(cmd: ParsedCommand): Promise<BotResponse> {
  switch (cmd.action) {
    case 'income':
      return handleIncome(cmd)
    case 'expense':
      return handleExpense(cmd)
    case 'transfer':
      return handleTransfer(cmd)
    case 'balance':
      return handleBalance(cmd)
    case 'history':
      return handleHistory(cmd)
    case 'help':
      return { text: getHelpText(), success: true }
    case 'goal':
    case 'create_goal':
      return handleCreateGoal(cmd)
    case 'update_goal':
      return handleUpdateGoal(cmd)
    case 'note':
      return handleNote(cmd)
    case 'appointment':
      return handleAppointment(cmd)
    case 'task':
      return handleTask(cmd)
    case 'account_list':
      return handleAccountList()
    case 'account_info':
      return handleAccountInfo(cmd)
    default:
      return {
        text: `❓ ไม่เข้าใจคำสั่ง "${cmd.rawText}"\n\nพิมพ์ "ช่วย" เพื่อดูวิธีใช้งาน`,
        success: false,
      }
  }
}
