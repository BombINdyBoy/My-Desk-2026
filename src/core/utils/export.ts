import { Record as DeskRecord } from '../types/record'
import { format, parseISO } from 'date-fns'
import { th } from 'date-fns/locale'

const CATEGORY_LABELS: Record<string, string> = {
  event: 'เหตุการณ์',
  task: 'งาน',
  finance: 'การเงิน',
  note: 'บันทึก',
  reminder: 'แจ้งเตือน',
  goal: 'เป้าหมาย',
}

const CATEGORY_COLORS: Record<string, string> = {
  event: '#6c5ce7',
  task: '#00b894',
  finance: '#fdcb6e',
  note: '#74b9ff',
  reminder: '#fd79a8',
  goal: '#a29bfe',
}

/* ─── Generate printable HTML for records ─── */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatDate(isoString: string): string {
  try {
    return format(parseISO(isoString), 'd MMM yyyy HH:mm', { locale: th })
  } catch {
    return isoString
  }
}

function formatCurrency(amount: number): string {
  return `฿${amount.toLocaleString('th-TH')}`
}

export function generateRecordsPrintHtml(records: DeskRecord[], title: string = 'MyDesk — รายการบันทึก'): string {
  const now = new Date()
  const printDate = format(now, 'd MMMM yyyy HH:mm', { locale: th })

  // Group records by category
  const grouped: Record<string, DeskRecord[]> = {}
  for (const r of records) {
    const cat = r.category || 'other'
    if (!grouped[cat]) grouped[cat] = []
    grouped[cat].push(r)
  }

  let rows = ''
  let idx = 1

  for (const [category, catRecords] of Object.entries(grouped)) {
    rows += `
      <tr class="category-header">
        <td colspan="5" style="background:${CATEGORY_COLORS[category] || '#6c5ce7'}20; color:${CATEGORY_COLORS[category] || '#6c5ce7'}; font-weight:600; padding:8px 12px;">
          ${category === 'finance' ? '💰' : category === 'event' ? '📅' : category === 'task' ? '🎯' : category === 'note' ? '📝' : category === 'reminder' ? '🔔' : '📋'}
          ${CATEGORY_LABELS[category] || category} (${catRecords.length})
        </td>
      </tr>`

    for (const record of catRecords) {
      const color = record.color || CATEGORY_COLORS[category] || '#6c5ce7'
      const dateRange = record.startDate
        ? record.endDate
          ? `${formatDate(record.startDate)} — ${formatDate(record.endDate)}`
          : formatDate(record.startDate)
        : '—'
      const finance = record.amount !== undefined
        ? `<span style="color:${record.financeType === 'income' ? '#00b894' : '#ff7675'}">${record.financeType === 'income' ? '+' : '-'}${formatCurrency(record.amount)}</span>`
        : '—'

      rows += `
        <tr>
          <td style="width:4px; padding:0; background:${color};"></td>
          <td style="padding:8px 12px; font-weight:500;">${escapeHtml(record.title)}</td>
          <td style="padding:8px 12px; color:#64748b; font-size:13px;">${dateRange}</td>
          <td style="padding:8px 12px; font-size:13px;">${finance}</td>
          <td style="padding:8px 12px; color:#94a3b8; font-size:12px;">${escapeHtml(record.description || record.content || '')}</td>
        </tr>`
      idx++
    }
  }

  return `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(title)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Sarabun', sans-serif; color: #1a1b2e; padding: 2rem; }
    .header { text-align: center; margin-bottom: 2rem; padding-bottom: 1rem; border-bottom: 2px solid #e2e8f0; }
    .header h1 { font-size: 1.5rem; font-weight: 700; margin-bottom: 0.5rem; }
    .header .subtitle { color: #64748b; font-size: 0.875rem; }
    .header .logo { font-size: 2rem; margin-bottom: 0.5rem; }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
    th { background: #f1f5f9; padding: 8px 12px; text-align: left; font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 2px solid #e2e8f0; }
    td { border-bottom: 1px solid #f1f5f9; vertical-align: top; }
    .category-header td { border-bottom: 2px solid #e2e8f0; }
    .footer { text-align: center; margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 11px; }
    .summary { display: flex; justify-content: center; gap: 2rem; margin: 1rem 0; }
    .summary-item { text-align: center; }
    .summary-item .value { font-size: 1.25rem; font-weight: 700; }
    .summary-item .label { font-size: 0.75rem; color: #64748b; }
    @media print {
      body { padding: 0; font-size: 12px; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">📋</div>
    <h1>${escapeHtml(title)}</h1>
    <div class="subtitle">พิมพ์เมื่อ ${escapeHtml(printDate)} • ${records.length} รายการ</div>
  </div>

  <div class="summary">
    <div class="summary-item">
      <div class="value">${records.length}</div>
      <div class="label">รายการทั้งหมด</div>
    </div>
    <div class="summary-item">
      <div class="value" style="color:#6c5ce7">${records.filter(r => r.category === 'event').length}</div>
      <div class="label">เหตุการณ์</div>
    </div>
    <div class="summary-item">
      <div class="value" style="color:#00b894">${records.filter(r => r.category === 'task').length}</div>
      <div class="label">งาน</div>
    </div>
    <div class="summary-item">
      <div class="value" style="color:#fdcb6e">${records.filter(r => r.category === 'finance').length}</div>
      <div class="label">การเงิน</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:4px;"></th>
        <th>ชื่อรายการ</th>
        <th>วันที่</th>
        <th>จำนวนเงิน</th>
        <th>รายละเอียด</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>

  <div class="footer">
    MyDesk — Personal Productivity & Family Finance App<br>
    พิมพ์โดยอัตโนมัติ • ${escapeHtml(printDate)}
  </div>
</body>
</html>`
}

/* ─── Generate printable HTML for calendar ─── */

export function generateCalendarPrintHtml(
  records: DeskRecord[],
  monthDate: Date,
  weekStartDay: 0 | 1 = 1
): string {
  const title = `ปฏิทิน — ${format(monthDate, 'MMMM yyyy', { locale: th })}`
  const now = new Date()
  const printDate = format(now, 'd MMMM yyyy HH:mm', { locale: th })

  // Filter events for this month
  const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1)
  const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0)

  const monthEvents = records.filter(r => {
    if (!r.startDate || r.category !== 'event') return false
    const start = parseISO(r.startDate)
    return start >= monthStart && start <= monthEnd
  }).sort((a, b) => {
    const aDate = parseISO(a.startDate!)
    const bDate = parseISO(b.startDate!)
    return aDate.getTime() - bDate.getTime()
  })

  // Generate day rows
  const daysInMonth = monthEnd.getDate()
  let dayRows = ''

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(monthDate.getFullYear(), monthDate.getMonth(), day)
    const dayEvents = monthEvents.filter(r => {
      const start = parseISO(r.startDate!)
      return start.getDate() === day
    })
    const dayName = format(date, 'EEE', { locale: th })
    const isWeekend = date.getDay() === 0 || date.getDay() === 6

    let eventsHtml = ''
    for (const event of dayEvents) {
      const color = event.color || '#6c5ce7'
      const time = event.startDate ? format(parseISO(event.startDate), 'HH:mm') : ''
      eventsHtml += `
        <div style="display:flex; align-items:center; gap:6px; margin:2px 0;">
          <div style="width:8px; height:8px; border-radius:50%; background:${color}; flex-shrink:0;"></div>
          <span style="font-size:13px;"><strong>${escapeHtml(event.title)}</strong> ${time ? `(${time})` : ''}</span>
        </div>`
    }

    dayRows += `
      <tr style="${isWeekend ? 'background:#f8fafc;' : ''}">
        <td style="padding:6px 12px; font-weight:600; width:60px; color:${isWeekend ? '#94a3b8' : '#1a1b2e'};">
          ${day} ${dayName}
        </td>
        <td style="padding:6px 12px;">
          ${eventsHtml || '<span style="color:#cbd5e1; font-size:12px;">—</span>'}
        </td>
      </tr>`
  }

  return `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(title)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Sarabun', sans-serif; color: #1a1b2e; padding: 2rem; }
    .header { text-align: center; margin-bottom: 2rem; padding-bottom: 1rem; border-bottom: 2px solid #e2e8f0; }
    .header h1 { font-size: 1.5rem; font-weight: 700; margin-bottom: 0.5rem; }
    .header .subtitle { color: #64748b; font-size: 0.875rem; }
    .header .logo { font-size: 2rem; margin-bottom: 0.5rem; }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
    th { background: #f1f5f9; padding: 8px 12px; text-align: left; font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 2px solid #e2e8f0; }
    td { border-bottom: 1px solid #f1f5f9; vertical-align: top; }
    .footer { text-align: center; margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 11px; }
    @media print {
      body { padding: 0; font-size: 11px; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">📅</div>
    <h1>${escapeHtml(title)}</h1>
    <div class="subtitle">พิมพ์เมื่อ ${escapeHtml(printDate)} • ${monthEvents.length} เหตุการณ์</div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:100px;">วันที่</th>
        <th>เหตุการณ์</th>
      </tr>
    </thead>
    <tbody>
      ${dayRows}
    </tbody>
  </table>

  <div class="footer">
    MyDesk — Personal Productivity & Family Finance App<br>
    พิมพ์โดยอัตโนมัติ • ${escapeHtml(printDate)}
  </div>
</body>
</html>`
}

/* ─── Open print window ─── */

export function openPrintWindow(html: string, filename: string = 'mydesk'): void {
  const printWindow = window.open('', '_blank', 'width=800,height=600')
  if (!printWindow) {
    alert('ไม่สามารถเปิดหน้าต่างพิมพ์ได้ — กรุณาอนุญาต popup')
    return
  }
  printWindow.document.write(html)
  printWindow.document.close()

  // Wait for fonts to load, then print
  setTimeout(() => {
    printWindow.focus()
    printWindow.print()
  }, 1000)
}
