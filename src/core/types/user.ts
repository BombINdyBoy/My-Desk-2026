// ========== User Types ==========

export interface UserProfile {
  id: string
  name: string
  avatar: string
  color: string
  email?: string
  phone?: string
  role: 'admin' | 'member' | 'child'
  createdAt: string
}

export interface UserGroup {
  id: string
  name: string
  description: string
  icon: string
  color: string
  members: string[]  // User IDs
  createdBy: string
  createdAt: string
}

export interface UserSession {
  userId: string
  groupId: string
  lastActive: string
}

// ========== Default Users (ครอบครัว) ==========
export const DEFAULT_USERS: UserProfile[] = [
  {
    id: 'user-thanawat',
    name: 'ธนวัฒน์',
    avatar: '👨',
    color: '#3b82f6',
    role: 'admin',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'user-prangrit',
    name: 'ปรางฤทัย',
    avatar: '👩',
    color: '#ec4899',
    role: 'member',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'user-luk',
    name: 'ลูกสาว',
    avatar: '👧',
    color: '#f59e0b',
    role: 'child',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'user-mae',
    name: 'คุณแม่',
    avatar: '👵',
    color: '#8b5cf6',
    role: 'member',
    createdAt: new Date().toISOString(),
  },
]

// ========== Default Groups (กลุ่ม) ==========
export const DEFAULT_GROUPS: UserGroup[] = [
  {
    id: 'group-family',
    name: 'ครอบครัว',
    description: 'กลุ่มครอบครัวหลัก',
    icon: '👨‍👩‍👧‍👦',
    color: '#10b981',
    members: ['user-thanawat', 'user-prangrit', 'user-luk', 'user-mae'],
    createdBy: 'user-thanawat',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'group-work',
    name: 'ที่ทำงาน',
    description: 'กลุ่มเพื่อนร่วมงาน',
    icon: '💼',
    color: '#3b82f6',
    members: ['user-thanawat'],
    createdBy: 'user-thanawat',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'group-friends',
    name: 'เพื่อนๆ',
    description: 'กลุ่มเพื่อน',
    icon: '👥',
    color: '#f59e0b',
    members: ['user-thanawat', 'user-prangrit'],
    createdBy: 'user-thanawat',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'group-trip',
    name: 'ทริปญี่ปุ่น',
    description: 'กลุ่มแชร์ค่าใช้จ่ายทริปญี่ปุ่น',
    icon: '✈️',
    color: '#ec4899',
    members: ['user-thanawat', 'user-prangrit'],
    createdBy: 'user-thanawat',
    createdAt: new Date().toISOString(),
  },
]

// ========== Helper Functions ==========
export function getUserById(users: UserProfile[], id: string): UserProfile | undefined {
  return users.find(u => u.id === id)
}

export function getUsersByGroup(groups: UserGroup[], groupId: string, allUsers: UserProfile[]): UserProfile[] {
  const group = groups.find(g => g.id === groupId)
  if (!group) return []
  return allUsers.filter(u => group.members.includes(u.id))
}

export function getGroupsForUser(groups: UserGroup[], userId: string): UserGroup[] {
  return groups.filter(g => g.members.includes(userId))
}

export function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    admin: '👑 แอดมิน',
    member: '👤 สมาชิก',
    child: '👶 ลูก',
  }
  return labels[role] || '👤 สมาชิก'
}

export function getRoleColor(role: string): string {
  const colors: Record<string, string> = {
    admin: '#f59e0b',
    member: '#3b82f6',
    child: '#06b6d4',
  }
  return colors[role] || '#64748b'
}
