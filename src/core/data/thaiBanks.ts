// Thai Banks with emoji logos and full names
export interface ThaiBank {
  id: string
  name: string
  shortName: string
  emoji: string
  color: string
  onlineUrl: string
}

export const THAI_BANKS: ThaiBank[] = [
  { id: 'kbank', name: 'ธนาคารกสิกรไทย', shortName: 'กสิกรไทย', emoji: '🟦', color: '#004d8f', onlineUrl: 'https://www.kasikornbank.com' },
  { id: 'scb', name: 'ธนาคารไทยพาณิชย์', shortName: 'ไทยพาณิชย์', emoji: '🟪', color: '#6e258e', onlineUrl: 'https://www.scb.co.th' },
  { id: 'bbl', name: 'ธนาคารกรุงเทพ', shortName: 'กรุงเทพ', emoji: '🟥', color: '#e31837', onlineUrl: 'https://www.bangkokbank.com' },
  { id: 'krungthai', name: 'ธนาคารกรุงไทย', shortName: 'กรุงไทย', emoji: '🟩', color: '#00a651', onlineUrl: 'https://krungthai.com' },
  { id: 'bay', name: 'ธนาคารกรุงศรีอยุธยา', shortName: 'กรุงศรี', emoji: '🟧', color: '#f7941d', onlineUrl: 'https://www.krungsri.com' },
  { id: 'gsb', name: 'ธนาคารออมสิน', shortName: 'ออมสิน', emoji: '🔴', color: '#ed1c24', onlineUrl: 'https://www.gsb.or.th' },
  { id: 'ttb', name: 'ธนาคารทหารไทยธนชาต', shortName: 'TTB', emoji: '🔵', color: '#0072ce', onlineUrl: 'https://www.ttbbank.com' },
  { id: 'lhbank', name: 'ธนาคารแลนด์แอนด์เฮ้าส์', shortName: 'LH Bank', emoji: '🟢', color: '#00a651', onlineUrl: 'https://www.lhbank.co.th' },
  { id: 'tisco', name: 'ธนาคารทิสโก้', shortName: 'ทิสโก้', emoji: '🟡', color: '#ffd700', onlineUrl: 'https://www.tisco.co.th' },
  { id: 'icbc', name: 'ธนาคารไอซีบีซี', shortName: 'ICBC', emoji: '🔴', color: '#c41230', onlineUrl: 'https://www.icbcthai.com' },
  { id: 'cimb', name: 'ธนาคารซีไอเอ็มบี', shortName: 'CIMB', emoji: '🟥', color: '#ed1b2f', onlineUrl: 'https://www.cimbthai.com' },
  { id: 'uob', name: 'ธนาคารยูโอบี', shortName: 'UOB', emoji: '🔵', color: '#003da5', onlineUrl: 'https://www.uob.co.th' },
  { id: 'mega', name: 'ธนาคารเมกอออฟชั่น', shortName: 'Mega', emoji: '🟣', color: '#6c239e', onlineUrl: '' },
  { id: 'kccb', name: 'ธนาคารเกียรตินาคินภัทร', shortName: 'เกียรตินาคิน', emoji: '🟤', color: '#8b4513', onlineUrl: 'https://bank.kkpfg.com' },
]

export function getBankById(id: string): ThaiBank | undefined {
  return THAI_BANKS.find(b => b.id === id)
}

export function getBankDisplay(bankId: string): string {
  const bank = getBankById(bankId)
  return bank ? `${bank.emoji} ${bank.shortName}` : bankId
}
