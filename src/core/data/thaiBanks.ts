// Thai Banks with emoji logos and full names
export interface ThaiBank {
  id: string
  name: string
  shortName: string
  emoji: string
  color: string
}

export const THAI_BANKS: ThaiBank[] = [
  { id: 'kbank', name: 'ธนาคารกสิกรไทย', shortName: 'กสิกรไทย', emoji: '🟦', color: '#004d8f' },
  { id: 'scb', name: 'ธนาคารไทยพาณิชย์', shortName: 'ไทยพาณิชย์', emoji: '🟪', color: '#6e258e' },
  { id: 'bbl', name: 'ธนาคารกรุงเทพ', shortName: 'กรุงเทพ', emoji: '🟥', color: '#e31837' },
  { id: 'krungthai', name: 'ธนาคารกรุงไทย', shortName: 'กรุงไทย', emoji: '🟩', color: '#00a651' },
  { id: 'bay', name: 'ธนาคารกรุงศรีอยุธยา', shortName: 'กรุงศรี', emoji: '🟧', color: '#f7941d' },
  { id: 'gsb', name: 'ธนาคารออมสิน', shortName: 'ออมสิน', emoji: '🔴', color: '#ed1c24' },
  { id: 'ttb', name: 'ธนาคารทหารไทยธนชาต', shortName: 'TTB', emoji: '🔵', color: '#0072ce' },
  { id: 'lhbank', name: 'ธนาคารแลนด์แอนด์เฮ้าส์', shortName: 'LH Bank', emoji: '🟢', color: '#00a651' },
  { id: 'tisco', name: 'ธนาคารทิสโก้', shortName: 'ทิสโก้', emoji: '🟡', color: '#ffd700' },
  { id: 'icbc', name: 'ธนาคารไอซีบีซี', shortName: 'ICBC', emoji: '🔴', color: '#c41230' },
  { id: 'cimb', name: 'ธนาคารซีไอเอ็มบี', shortName: 'CIMB', emoji: '🟥', color: '#ed1b2f' },
  { id: 'uob', name: 'ธนาคารยูโอบี', shortName: 'UOB', emoji: '🔵', color: '#003da5' },
  { id: 'mega', name: 'ธนาคารเมกอออฟชั่น', shortName: 'Mega', emoji: '🟣', color: '#6c239e' },
  { id: 'kccb', name: 'ธนาคารเกียรตินาคินภัทร', shortName: 'เกียรตินาคิน', emoji: '🟤', color: '#8b4513' },
]

export function getBankById(id: string): ThaiBank | undefined {
  return THAI_BANKS.find(b => b.id === id)
}

export function getBankDisplay(bankId: string): string {
  const bank = getBankById(bankId)
  return bank ? `${bank.emoji} ${bank.shortName}` : bankId
}
