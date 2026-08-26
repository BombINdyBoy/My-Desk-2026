// LINE Bot Integration for MyDesk
// Handles LINE webhook events and message processing

import { parseThaiCommand, ParsedCommand } from './thaiParser'
import { handleBotCommand, BotResponse } from './handlers'
import { loadFromStorage, saveToStorage } from '../store/storage'

export interface LineBotConfig {
  channelAccessToken: string
  channelSecret: string
  webhookUrl: string
  isEnabled: boolean
}

// LINE Bot configuration persistence
const CONFIG_KEY = 'mydesk:linebot:config'

export function getLineBotConfig(): LineBotConfig {
  return loadFromStorage<LineBotConfig>(CONFIG_KEY, {
    channelAccessToken: '',
    channelSecret: '',
    webhookUrl: '',
    isEnabled: false,
  })
}

export function saveLineBotConfig(config: LineBotConfig): void {
  saveToStorage(CONFIG_KEY, config)
}

// LINE Messaging API message types
interface LineTextMessage {
  type: 'text'
  text: string
}

interface LineStickerMessage {
  type: 'sticker'
  packageId: string
  stickerId: string
}

type LineMessage = LineTextMessage | LineStickerMessage

// LINE reply message
interface LineReplyRequest {
  replyToken: string
  messages: LineMessage[]
}

// LINE push message
interface LinePushRequest {
  to: string
  messages: LineMessage[]
}

// Send reply via LINE API
async function sendLineReply(config: LineBotConfig, replyToken: string, messages: LineMessage[]): Promise<boolean> {
  if (!config.channelAccessToken) return false

  try {
    const response = await fetch('https://api.line.me/v2/bot/message/reply', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.channelAccessToken}`,
      },
      body: JSON.stringify({ replyToken, messages } as LineReplyRequest),
    })
    return response.ok
  } catch (error) {
    console.error('LINE reply error:', error)
    return false
  }
}

// Send push message via LINE API
export async function sendLinePush(config: LineBotConfig, userId: string, messages: LineMessage[]): Promise<boolean> {
  if (!config.channelAccessToken || !userId) return false

  try {
    const response = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.channelAccessToken}`,
      },
      body: JSON.stringify({ to: userId, messages } as LinePushRequest),
    })
    return response.ok
  } catch (error) {
    console.error('LINE push error:', error)
    return false
  }
}

// Process incoming LINE webhook event
export async function processLineEvent(
  event: any,
  config: LineBotConfig
): Promise<BotResponse | null> {
  if (event.type !== 'message' || event.message.type !== 'text') {
    return null
  }

  const text = event.message.text.trim()
  if (!text) return null

  // Parse the Thai command
  const parsed = parseThaiCommand(text)

  // Handle the command
  const response = await handleBotCommand(parsed)

  // Send reply
  if (config.channelAccessToken && event.replyToken) {
    await sendLineReply(config, event.replyToken, [
      { type: 'text', text: response.text },
    ])
  }

  return response
}

// Simulate a LINE message (for testing without webhook)
export async function simulateLineMessage(text: string): Promise<BotResponse> {
  const parsed = parseThaiCommand(text)
  const response = await handleBotCommand(parsed)
  return response
}

// Webhook endpoint handler (for Electron local server)
export function createWebhookHandler(config: LineBotConfig) {
  return async (req: any, res: any) => {
    // Verify webhook signature (simplified)
    if (req.method !== 'POST') {
      res.writeHead(405)
      res.end('Method Not Allowed')
      return
    }

    let body = ''
    req.on('data', (chunk: string) => { body += chunk })
    req.on('end', async () => {
      try {
        const data = JSON.parse(body)

        if (data.events && Array.isArray(data.events)) {
          for (const event of data.events) {
            await processLineEvent(event, config)
          }
        }

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: true }))
      } catch (error) {
        console.error('Webhook error:', error)
        res.writeHead(500)
        res.end(JSON.stringify({ error: 'Internal Server Error' }))
      }
    })
  }
}

// Generate webhook URL instructions
export function getWebhookInstructions(localPort: number): string {
  return `🔗 วิธีตั้งค่า LINE Bot Webhook

1. ไปที่ [LINE Developers Console](https://developers.line.biz/console/)
2. สร้าง Provider + Channel (Messaging API)
3. เปิด "Use webhooks" = On
4. ตั้ง Webhook URL:
   https://your-ngrok-url/webhook

   สำหรับทดสอบ locally:
   ngrok http ${localPort}
   แล้วใช้ URL จาก ngrok

5. ตั้งค่า Channel Access Token และ Channel Secret
   ในหน้าตั้งค่า MyDesk Bot

6. เพิ่ม LINE Official Account เป็นเพื่อน
   แล้วลองพิมพ์ "ยอดเงิน" เพื่อทดสอบ`
}
