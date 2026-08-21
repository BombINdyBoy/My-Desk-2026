const PREFIX = 'mydesk:'

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined') return fallback
    const raw = localStorage.getItem(PREFIX + key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined') return
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch (err) {
    console.error(`[MyDesk] Failed to save "${key}" to localStorage:`, err)
  }
}

export function removeFromStorage(key: string): void {
  try {
    if (typeof window === 'undefined') return
    localStorage.removeItem(PREFIX + key)
  } catch {
    // ignore
  }
}
