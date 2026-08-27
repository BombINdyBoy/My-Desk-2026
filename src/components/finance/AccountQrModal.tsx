import React, { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Copy, Download, ExternalLink, QrCode, Send, X } from 'lucide-react'
import { SubAccount } from '../../core/types/personalAccount'

interface AccountQrModalProps {
  account: SubAccount
  onClose: () => void
}

export function AccountQrModal({ account, onClose }: AccountQrModalProps) {
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [copied, setCopied] = useState(false)

  const bankInfo = account.bankName || 'ไม่ระบุสถาบันการเงิน'
  const payload = [
    'MyDesk Payment Request',
    `บัญชี: ${account.name}`,
    `ธนาคาร/สถาบันการเงิน: ${bankInfo}`,
    account.accountName ? `ชื่อบัญชี: ${account.accountName}` : '',
    account.accountNumber ? `เลขบัญชี: ${account.accountNumber}` : '',
    amount ? `จำนวนเงิน: ${Number(amount).toLocaleString('th-TH')} บาท` : 'จำนวนเงิน: ให้ผู้ส่งระบุ',
    note ? `หมายเหตุ: ${note}` : '',
    account.onlineUrl ? `เว็บไซต์: ${account.onlineUrl}` : '',
  ].filter(Boolean).join('\n')

  useEffect(() => {
    QRCode.toDataURL(payload, { width: 280, margin: 2, errorCorrectionLevel: 'M' })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''))
  }, [payload])

  const copyPayload = async () => {
    await navigator.clipboard.writeText(payload)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const sharePayload = async () => {
    if (navigator.share) {
      await navigator.share({ title: 'ข้อมูลบัญชีสำหรับรับเงิน', text: payload })
    } else {
      await copyPayload()
    }
  }

  const downloadQr = () => {
    if (!qrDataUrl) return
    const link = document.createElement('a')
    link.href = qrDataUrl
    link.download = `mydesk-${account.name.replace(/\s+/g, '-')}-qr.png`
    link.click()
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-md max-h-[90vh] overflow-auto bg-surface-900 border border-surface-700 rounded-2xl shadow-2xl" onClick={event => event.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-surface-700">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2"><QrCode size={18} className="text-primary-400" /> QR รับเงิน</h2>
            <p className="text-xs text-surface-400 mt-1">{account.name}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-surface-700 text-surface-400"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-surface-400 mb-1">จำนวนเงิน (บาท)</label>
              <input type="number" min="0" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} className="input w-full" placeholder="ไม่ระบุ" />
            </div>
            <div>
              <label className="block text-xs text-surface-400 mb-1">หมายเหตุ</label>
              <input value={note} onChange={event => setNote(event.target.value)} className="input w-full" placeholder="เช่น ค่าอาหาร" />
            </div>
          </div>
          <div className="flex justify-center rounded-xl bg-white p-4 min-h-[312px] items-center">
            {qrDataUrl ? <img src={qrDataUrl} alt="QR ข้อมูลบัญชี" className="w-[280px] h-[280px]" /> : <span className="text-sm text-surface-500">กำลังสร้าง QR...</span>}
          </div>
          <div className="p-3 rounded-xl bg-surface-800 border border-surface-700 text-xs text-surface-300 whitespace-pre-wrap">{payload}</div>
          <p className="text-[11px] text-amber-300">QR นี้เป็น QR ข้อมูลสำหรับแชร์ ผู้รับควรตรวจสอบชื่อธนาคาร ชื่อบัญชี และเลขบัญชีก่อนโอนเงิน</p>
          <div className="grid grid-cols-4 gap-2">
            <button onClick={copyPayload} className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-surface-700 hover:bg-surface-600 text-surface-300 text-xs"><Copy size={13} /> {copied ? 'แล้ว' : 'คัดลอก'}</button>
            <button onClick={downloadQr} className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-surface-700 hover:bg-surface-600 text-surface-300 text-xs"><Download size={13} /> QR</button>
            <button onClick={sharePayload} className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-primary-600/80 hover:bg-primary-500 text-white text-xs"><Send size={13} /> แชร์</button>
            {account.onlineUrl ? <button onClick={() => window.open(account.onlineUrl, '_blank', 'noopener,noreferrer')} className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-surface-700 hover:bg-surface-600 text-surface-300 text-xs"><ExternalLink size={13} /> เว็บ</button> : <span />}
          </div>
        </div>
      </div>
    </div>
  )
}
