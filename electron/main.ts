import { app, BrowserWindow, Notification, dialog, ipcMain } from 'electron'
import { mkdirSync, readdirSync, rmSync, statSync } from 'fs'
import { readFile, writeFile } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

// Polyfill __dirname for ESM builds (Electron 31+ uses ESM in main process)
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const isDev = process.env.NODE_ENV === 'development' || process.env.VITE_DEV_SERVER_URL
let mainWindow: BrowserWindow | null = null
let uuidv4: (options?: any) => string
let SQL: any = null
let db: any = null
let reminderTimer: ReturnType<typeof setInterval> | null = null

const BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000
const MAX_DATABASE_BACKUPS = 14
const REMINDER_CHECK_INTERVAL_MS = 30 * 1000
const REMINDER_GRACE_PERIOD_MS = 5 * 60 * 1000
const DATABASE_TABLES = ['records', 'account_books', 'settings', 'challenge_entries', 'custom_categories'] as const
type DatabaseTable = typeof DATABASE_TABLES[number]

function getBackupDirectory() {
  return path.join(app.getPath('userData'), 'backups')
}

function getBackupFiles() {
  const backupDirectory = getBackupDirectory()
  try {
    return readdirSync(backupDirectory)
      .filter(file => /^mydesk-.*\.db$/.test(file))
      .map(file => ({
        file,
        path: path.join(backupDirectory, file),
      }))
      .sort((a, b) => statSync(b.path).mtimeMs - statSync(a.path).mtimeMs)
  } catch (error: any) {
    if (error?.code === 'ENOENT') return []
    throw error
  }
}

function pruneOldBackups() {
  const staleBackups = getBackupFiles().slice(MAX_DATABASE_BACKUPS)
  for (const backup of staleBackups) {
    rmSync(backup.path)
  }
}

async function saveDatabase() {
  if (!db) return
  const dbPath = path.join(app.getPath('userData'), 'mydesk.db')
  const data = db.export()
  await writeFile(dbPath, Buffer.from(data))
}

async function createDatabaseBackup() {
  if (!db) return

  const backupDirectory = getBackupDirectory()
  mkdirSync(backupDirectory, { recursive: true })

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupPath = path.join(backupDirectory, `mydesk-${timestamp}.db`)
  const data = db.export()
  await writeFile(backupPath, Buffer.from(data))
  pruneOldBackups()
  console.info(`Database backup created: ${backupPath}`)
}

async function createScheduledDatabaseBackup() {
  const latestBackup = getBackupFiles()[0]
  const backupIsDue = !latestBackup || Date.now() - statSync(latestBackup.path).mtimeMs >= BACKUP_INTERVAL_MS

  if (backupIsDue) {
    await createDatabaseBackup()
  }
}

type ReminderRecord = {
  id: string
  title: string
  description?: string
  reminderTime: string
  repeat?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'
}

function getReminderOccurrence(record: ReminderRecord, now: Date) {
  const initial = new Date(record.reminderTime)
  if (Number.isNaN(initial.getTime()) || initial > now) return null

  const repeat = record.repeat || 'none'
  if (repeat === 'none') return initial

  const occurrence = new Date(now)
  occurrence.setHours(initial.getHours(), initial.getMinutes(), initial.getSeconds(), 0)

  if (repeat === 'weekly' && occurrence.getDay() !== initial.getDay()) return null
  if (repeat === 'monthly') {
    const day = Math.min(initial.getDate(), new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate())
    occurrence.setDate(day)
  }
  if (repeat === 'yearly') {
    if (occurrence.getMonth() !== initial.getMonth()) return null
    const day = Math.min(initial.getDate(), new Date(now.getFullYear(), initial.getMonth() + 1, 0).getDate())
    occurrence.setDate(day)
  }

  return occurrence
}

function checkReminders() {
  if (!db || !Notification.isSupported()) return

  const now = new Date()
  const reminders = db.prepare(`
    SELECT id, title, description, reminderTime, repeat
    FROM records
    WHERE notification = 1 AND reminderTime IS NOT NULL
  `).all() as ReminderRecord[]

  for (const record of reminders) {
    const occurrence = getReminderOccurrence(record, now)
    if (!occurrence) continue

    const elapsed = now.getTime() - occurrence.getTime()
    if (elapsed < 0 || elapsed > REMINDER_GRACE_PERIOD_MS) continue

    const notificationKey = `notificationSent:${record.id}:${occurrence.toISOString()}`
    const alreadySent = db.prepare('SELECT 1 FROM settings WHERE key = ?').get(notificationKey)
    if (alreadySent) continue

    new Notification({
      title: `🔔 ${record.title}`,
      body: record.description || 'ถึงเวลาสำหรับรายการนี้แล้ว',
    }).show()
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(notificationKey, now.toISOString())
  }
}

function startReminderScheduler() {
  checkReminders()
  reminderTimer = setInterval(checkReminders, REMINDER_CHECK_INTERVAL_MS)
}

function getTableColumns(table: DatabaseTable) {
  return (db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>).map(column => column.name)
}

function csvValue(value: unknown) {
  const text = value === null || value === undefined ? '' : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

function parseCsv(content: string) {
  const rows: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index]
    if (quoted && character === '"' && content[index + 1] === '"') {
      value += '"'
      index += 1
    } else if (character === '"') {
      quoted = !quoted
    } else if (!quoted && character === ',') {
      row.push(value)
      value = ''
    } else if (!quoted && (character === '\n' || character === '\r')) {
      if (character === '\r' && content[index + 1] === '\n') index += 1
      row.push(value)
      if (row.some(cell => cell !== '')) rows.push(row)
      row = []
      value = ''
    } else {
      value += character
    }
  }
  row.push(value)
  if (row.some(cell => cell !== '')) rows.push(row)
  return rows
}

async function exportDatabaseJson() {
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'ส่งออกข้อมูล MyDesk',
    defaultPath: `mydesk-backup-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [{ name: 'MyDesk JSON', extensions: ['json'] }],
  })
  if (canceled || !filePath) return { canceled: true }

  const data = Object.fromEntries(DATABASE_TABLES.map(table => [table, db.prepare(`SELECT * FROM ${table}`).all()]))
  await writeFile(filePath, JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data }, null, 2), 'utf8')
  return { canceled: false, filePath }
}

async function exportRecordsCsv() {
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'ส่งออกรายการ MyDesk เป็น CSV',
    defaultPath: `mydesk-records-${new Date().toISOString().slice(0, 10)}.csv`,
    filters: [{ name: 'CSV', extensions: ['csv'] }],
  })
  if (canceled || !filePath) return { canceled: true }

  const columns = getTableColumns('records')
  const records = db.prepare('SELECT * FROM records ORDER BY createdAt DESC').all() as Array<Record<string, unknown>>
  const csv = [columns, ...records.map(record => columns.map(column => record[column]))]
    .map(row => row.map(csvValue).join(','))
    .join('\n')
  await writeFile(filePath, `\uFEFF${csv}\n`, 'utf8')
  return { canceled: false, filePath }
}

function replaceDatabaseData(data: Record<DatabaseTable, Array<Record<string, unknown>>>) {
  for (const table of DATABASE_TABLES) {
    if (!Array.isArray(data[table])) throw new Error(`Invalid ${table} data`)
  }

  const replaceAll = db.transaction(() => {
    for (const table of ['challenge_entries', 'records', 'account_books', 'custom_categories', 'settings'] as DatabaseTable[]) {
      db.prepare(`DELETE FROM ${table}`).run()
    }
    for (const table of DATABASE_TABLES) {
      const columns = getTableColumns(table)
      const insert = db.prepare(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
      for (const row of data[table]) insert.run(...columns.map(column => row[column] ?? null))
    }
  })
  replaceAll()
}

function importRecordsCsv(content: string) {
  const [header, ...rows] = parseCsv(content)
  const columns = getTableColumns('records').filter(column => header.includes(column))
  for (const required of ['id', 'title', 'category', 'createdAt', 'updatedAt']) {
    if (!columns.includes(required)) throw new Error(`CSV is missing required column: ${required}`)
  }
  const updateColumns = columns.filter(column => column !== 'id')
  const statement = db.prepare(`INSERT INTO records (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})
    ON CONFLICT(id) DO UPDATE SET ${updateColumns.map(column => `${column} = excluded.${column}`).join(', ')}`)
  const importAll = db.transaction(() => {
    for (const row of rows) {
      const values = columns.map(column => {
        const value = row[header.indexOf(column)] ?? ''
        return value === '' ? null : value
      })
      statement.run(...values)
    }
  })
  importAll()
  return rows.length
}

async function importDatabaseData() {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: 'นำเข้าข้อมูล MyDesk',
    properties: ['openFile'],
    filters: [
      { name: 'MyDesk JSON', extensions: ['json'] },
      { name: 'Records CSV', extensions: ['csv'] },
    ],
  })
  if (canceled || !filePaths[0]) return { canceled: true }

  const filePath = filePaths[0]
  const content = await readFile(filePath, 'utf8')
  await createDatabaseBackup()

  if (path.extname(filePath).toLowerCase() === '.csv') {
    return { canceled: false, type: 'csv', imported: importRecordsCsv(content) }
  }

  const parsed = JSON.parse(content) as { version?: number; data?: Record<DatabaseTable, Array<Record<string, unknown>>> }
  if (parsed.version !== 1 || !parsed.data) throw new Error('This is not a supported MyDesk backup file')
  replaceDatabaseData(parsed.data)
  return { canceled: false, type: 'json', imported: DATABASE_TABLES.reduce((total, table) => total + parsed.data![table].length, 0) }
}

// Initialize SQLite database
async function initDatabase() {
  const userDataPath = app.getPath('userData')
  const dbPath = path.join(userDataPath, 'mydesk.db')
  
  const sqljs = await import('sql.js')
  const initSqlJs = sqljs.default || sqljs
  SQL = await initSqlJs()
  
  const uuidModule = await import('uuid')
  uuidv4 = uuidModule.v4
  
  // Load existing database or create new one
  try {
    const data = await readFile(dbPath)
    db = new SQL.Database(new Uint8Array(data))
  } catch {
    db = new SQL.Database()
  }
  
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL DEFAULT 'note',
      owner TEXT,
      createdBy TEXT,
      color TEXT,
      icon TEXT,
      startDate TEXT,
      endDate TEXT,
      allDay INTEGER DEFAULT 0,
      timezone TEXT,
      amount REAL,
      financeType TEXT,
      accountBookId TEXT,
      progress INTEGER DEFAULT 0,
      milestones TEXT,
      deadline TEXT,
      reminderTime TEXT,
      repeat TEXT,
      notification INTEGER DEFAULT 0,
      content TEXT,
      tags TEXT,
      parentId TEXT,
      relatedRecordIds TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (parentId) REFERENCES records(id),
      FOREIGN KEY (accountBookId) REFERENCES account_books(id)
    );

    CREATE TABLE IF NOT EXISTS account_books (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      targetAmount REAL,
      targetDate TEXT,
      color TEXT,
      icon TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS challenge_entries (
      id TEXT PRIMARY KEY,
      eventId TEXT NOT NULL,
      userId TEXT NOT NULL,
      entryDate TEXT NOT NULL,
      numericValue REAL,
      booleanValue INTEGER,
      note TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(eventId, userId, entryDate),
      FOREIGN KEY (eventId) REFERENCES records(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS custom_categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      createdBy TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `)

  // Backward-compatible columns for databases created by v1.0.
  const columns = db.prepare("PRAGMA table_info(records)").all() as Array<{ name: string }>
  const existing = new Set(columns.map(column => column.name))
  const additions: Array<[string, string]> = [
    ['modules', 'TEXT'],
    ['challengeType', 'TEXT'],
    ['challengeAggregation', 'TEXT'],
    ['targetValue', 'REAL'],
    ['targetValueMin', 'REAL'],
    ['challengeUnit', 'TEXT'],
    ['participantIds', 'TEXT'],
    ['activeDates', 'TEXT'],
    ['customCategoryId', 'TEXT'],
    ['recordType', 'TEXT'],
    ['recordSubType', 'TEXT'],
    ['bankAccountId', 'TEXT'],
    ['bankName', 'TEXT'],
    ['accountName', 'TEXT'],
    ['accountNumber', 'TEXT'],
  ]
  for (const [name, type] of additions) {
    if (!existing.has(name)) db.exec(`ALTER TABLE records ADD COLUMN ${name} ${type}`)
  }
  
  return db
}

// IPC Handlers
function setupIPC() {
  if (!db) return

  // Records CRUD
  const decodeRecord = (record: any) => {
    for (const key of ['modules', 'participantIds', 'activeDates']) {
      if (typeof record[key] === 'string' && record[key]) {
        try { record[key] = JSON.parse(record[key]) } catch { /* legacy/plain value */ }
      }
    }
    return record
  }
  const encodeRecord = (record: any) => {
    const copy = { ...record }
    for (const key of ['modules', 'participantIds', 'activeDates']) {
      if (Array.isArray(copy[key])) copy[key] = JSON.stringify(copy[key])
    }
    return copy
  }

  ipcMain.handle('records:getAll', () => {
    return (db.prepare('SELECT * FROM records ORDER BY createdAt DESC').all() as any[]).map(decodeRecord)
  })

  ipcMain.handle('records:getById', (_, id: string) => {
    const record = db.prepare('SELECT * FROM records WHERE id = ?').get(id) as any
    return record ? decodeRecord(record) : record
  })

  ipcMain.handle('records:create', async (_, record: any) => {
    const encoded = encodeRecord(record)
    const stmt = db.prepare(`
      INSERT INTO records (id, title, description, category, owner, createdBy, color, icon, 
        startDate, endDate, allDay, timezone, amount, financeType, accountBookId, 
        progress, milestones, deadline, reminderTime, repeat, notification, content, tags,
        parentId, relatedRecordIds, createdAt, updatedAt, modules, challengeType,
        challengeAggregation, targetValue, targetValueMin, challengeUnit, participantIds,
        activeDates, customCategoryId, recordType, recordSubType,
        bankAccountId, bankName, accountName, accountNumber)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    stmt.run([
      encoded.id, encoded.title, encoded.description, encoded.category, encoded.owner,
      encoded.createdBy, encoded.color, encoded.icon, encoded.startDate, encoded.endDate,
      encoded.allDay ? 1 : 0, encoded.timezone, encoded.amount, encoded.financeType,
      encoded.accountBookId, encoded.progress, encoded.milestones, encoded.deadline,
      encoded.reminderTime, encoded.repeat, encoded.notification ? 1 : 0,
      encoded.content, encoded.tags, encoded.parentId, encoded.relatedRecordIds,
      encoded.createdAt, encoded.updatedAt, encoded.modules, encoded.challengeType,
      encoded.challengeAggregation, encoded.targetValue, encoded.targetValueMin,
      encoded.challengeUnit, encoded.participantIds, encoded.activeDates,
      encoded.customCategoryId, encoded.recordType, encoded.recordSubType,
      encoded.bankAccountId, encoded.bankName, encoded.accountName, encoded.accountNumber
    ])
    await saveDatabase()
    return record
  })

  ipcMain.handle('records:update', async (_, id: string, updates: any) => {
    const encoded = encodeRecord(updates)
    const fields = Object.keys(encoded).map(k => `${k} = ?`).join(', ')
    const values = Object.values(encoded)
    db.prepare(`UPDATE records SET ${fields} WHERE id = ?`).run([...values, id])
    await saveDatabase()
    return decodeRecord(db.prepare('SELECT * FROM records WHERE id = ?').get(id) as any)
  })

  ipcMain.handle('records:delete', async (_, id: string) => {
    db.prepare('DELETE FROM records WHERE id = ?').run(id)
    await saveDatabase()
    return { success: true }
  })

  ipcMain.handle('records:deleteMultiple', async (_, ids: string[]) => {
    const placeholders = ids.map(() => '?').join(',')
    db.prepare(`DELETE FROM records WHERE id IN (${placeholders})`).run(...ids)
    await saveDatabase()
    return { success: true }
  })

  ipcMain.handle('records:getByDateRange', (_, startDate: string, endDate: string) => {
    return db.prepare(`
      SELECT * FROM records 
      WHERE startDate <= ? AND endDate >= ?
      ORDER BY startDate
    `).all(endDate, startDate)
  })

  // Account Books CRUD
  ipcMain.handle('accountBooks:getAll', () => {
    return db.prepare('SELECT * FROM account_books ORDER BY createdAt DESC').all()
  })

  ipcMain.handle('accountBooks:create', async (_, book: any) => {
    db.prepare(`
      INSERT INTO account_books (id, name, type, targetAmount, targetDate, color, icon, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(book.id, book.name, book.type, book.targetAmount, book.targetDate, 
      book.color, book.icon, book.createdAt, book.updatedAt)
    await saveDatabase()
    return book
  })

  ipcMain.handle('accountBooks:update', async (_, id: string, updates: any) => {
    const fields = Object.keys(updates).map(k => `${k} = ?`).join(', ')
    const values = Object.values(updates)
    db.prepare(`UPDATE account_books SET ${fields} WHERE id = ?`).run(...values, id)
    await saveDatabase()
    return db.prepare('SELECT * FROM account_books WHERE id = ?').get(id)
  })

  ipcMain.handle('accountBooks:delete', async (_, id: string) => {
    db.prepare('DELETE FROM account_books WHERE id = ?').run(id)
    await saveDatabase()
    return { success: true }
  })

  // Challenge entries: one aggregate row per event/user/day.
  ipcMain.handle('challengeEntries:getAll', () => db.prepare('SELECT * FROM challenge_entries ORDER BY entryDate DESC').all())
  ipcMain.handle('challengeEntries:getByEvent', (_, eventId: string) =>
    db.prepare('SELECT * FROM challenge_entries WHERE eventId = ? ORDER BY entryDate, userId').all(eventId)
  )
  ipcMain.handle('challengeEntries:upsert', async (_, entry: any) => {
    db.prepare(`
      INSERT INTO challenge_entries
        (id, eventId, userId, entryDate, numericValue, booleanValue, note, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(eventId, userId, entryDate) DO UPDATE SET
        numericValue = excluded.numericValue,
        booleanValue = excluded.booleanValue,
        note = excluded.note,
        updatedAt = excluded.updatedAt
    `).run(entry.id, entry.eventId, entry.userId, entry.entryDate, entry.numericValue,
      entry.booleanValue === undefined ? null : entry.booleanValue ? 1 : 0,
      entry.note, entry.createdAt, entry.updatedAt)
    await saveDatabase()
    return db.prepare('SELECT * FROM challenge_entries WHERE eventId = ? AND userId = ? AND entryDate = ?')
      .get(entry.eventId, entry.userId, entry.entryDate)
  })
  ipcMain.handle('challengeEntries:delete', async (_, id: string) => {
    db.prepare('DELETE FROM challenge_entries WHERE id = ?').run(id)
    await saveDatabase()
    return { success: true }
  })

  // Custom categories
  ipcMain.handle('customCategories:getAll', () => db.prepare('SELECT * FROM custom_categories ORDER BY createdAt DESC').all())
  ipcMain.handle('customCategories:create', async (_, category: any) => {
    db.prepare(`INSERT INTO custom_categories (id, name, icon, color, createdBy, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run(category.id, category.name, category.icon, category.color,
      category.createdBy, category.createdAt, category.updatedAt)
    await saveDatabase()
    return category
  })
  ipcMain.handle('customCategories:update', async (_, id: string, updates: any) => {
    const fields = Object.keys(updates).map(k => `${k} = ?`).join(', ')
    db.prepare(`UPDATE custom_categories SET ${fields} WHERE id = ?`).run(...Object.values(updates), id)
    await saveDatabase()
    return db.prepare('SELECT * FROM custom_categories WHERE id = ?').get(id)
  })
  ipcMain.handle('customCategories:delete', async (_, id: string) => {
    db.prepare('DELETE FROM custom_categories WHERE id = ?').run(id)
    await saveDatabase()
    return { success: true }
  })

  // Settings
  ipcMain.handle('settings:get', (_, key: string) => {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as any
    return row?.value
  })

  ipcMain.handle('settings:set', async (_, key: string, value: string) => {
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value)
    await saveDatabase()
  })

  // Data portability
  ipcMain.handle('data:exportJson', () => exportDatabaseJson())
  ipcMain.handle('data:exportRecordsCsv', () => exportRecordsCsv())
  ipcMain.handle('data:import', async () => {
    const result = await importDatabaseData()
    await saveDatabase()
    return result
  })

  // iCal export/import
  ipcMain.handle('data:exportICal', async () => {
    const { canceled, filePath } = await dialog.showSaveDialog({
      title: 'ส่งออกปฏิทินเป็น iCal',
      defaultPath: `mydesk-calendar-${new Date().toISOString().slice(0, 10)}.ics`,
      filters: [{ name: 'iCalendar', extensions: ['ics'] }],
    })
    if (canceled || !filePath) return { canceled: true }
    const records = db.prepare("SELECT * FROM records WHERE category = 'event' AND startDate IS NOT NULL").all()
    return { canceled: false, filePath, records }
  })

  ipcMain.handle('data:importICal', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'นำเข้าปฏิทินจาก iCal',
      properties: ['openFile'],
      filters: [{ name: 'iCalendar', extensions: ['ics'] }],
    })
    if (canceled || !filePaths[0]) return { canceled: true }
    const content = await readFile(filePaths[0], 'utf8')
    return { canceled: false, content }
  })

  // Notifications
  ipcMain.handle('notifications:show', (_, options: { title: string; body: string }) => {
    new Notification(options).show()
  })

  // ==================== AUTH ====================
  
  // OAuth config - replace with your actual client IDs
  const OAUTH_CONFIG: Record<string, { clientId: string; authUrl: string; scope: string }> = {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '329809000594-b8g43sitvc35lkhv3v60ne1q5jrclrp3.apps.googleusercontent.com',
      authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      scope: 'openid email profile'
    },
    facebook: {
      clientId: process.env.FACEBOOK_CLIENT_ID || 'YOUR_FACEBOOK_CLIENT_ID',
      authUrl: 'https://www.facebook.com/v18.0/dialog/oauth',
      scope: 'public_profile email'
    },
    line: {
      clientId: process.env.LINE_CHANNEL_ID || 'YOUR_LINE_CHANNEL_ID',
      authUrl: 'https://access.line.me/oauth2/v2.1/authorize',
      scope: 'profile openid email'
    },
    tiktok: {
      clientId: process.env.TIKTOK_CLIENT_KEY || 'YOUR_TIKTOK_CLIENT_KEY',
      authUrl: 'https://www.tiktok.com/v2/auth/authorize',
      scope: 'user.info.basic'
    }
  }
  
  const REDIRECT_PORT = 18523
  const REDIRECT_URI = `http://localhost:${REDIRECT_PORT}/callback`
  
  // Store current user in memory (persisted in settings table)
  let currentUser: any = null
  
  // Save user to settings
  function saveUser(user: any) {
    currentUser = user
    if (db) {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(
        'currentUser', JSON.stringify(user)
      )
    }
  }
  
  // Load user from settings
  function loadUser(): any {
    if (currentUser) return currentUser
    if (db) {
      const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('currentUser') as any
      if (row?.value) {
        currentUser = JSON.parse(row.value)
        return currentUser
      }
    }
    return null
  }
  
  // Clear user
  function clearUser() {
    currentUser = null
    if (db) {
      db.prepare('DELETE FROM settings WHERE key = ?').run('currentUser')
    }
  }
  
  // Open OAuth window
  async function openOAuthWindow(provider: string): Promise<any> {
    const config = OAUTH_CONFIG[provider]
    if (!config) throw new Error(`Unsupported provider: ${provider}`)
    
    // Generate state for CSRF protection
    const state = Math.random().toString(36).substring(2, 15)
    
    const authUrl = new URL(config.authUrl)
    authUrl.searchParams.set('client_id', config.clientId)
    authUrl.searchParams.set('redirect_uri', REDIRECT_URI)
    authUrl.searchParams.set('response_type', 'code')
    authUrl.searchParams.set('scope', config.scope)
    authUrl.searchParams.set('state', `${provider}:${state}`)
    
    return new Promise((resolve, reject) => {
      const authWindow = new BrowserWindow({
        width: 600,
        height: 700,
        show: true,
        resizable: true,
        minimizable: true,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true
        },
        parent: mainWindow || undefined,
        modal: false,
        title: `เข้าสู่ระบบด้วย ${provider.charAt(0).toUpperCase() + provider.slice(1)}`
      })
      
      // Handle redirect
      const { session } = authWindow.webContents
      session.webRequest.onBeforeRequest((details, callback) => {
        const url = new URL(details.url)
        
        if (url.hostname === 'localhost' && url.port === String(REDIRECT_PORT) && url.pathname === '/callback') {
          const code = url.searchParams.get('code')
          const returnedState = url.searchParams.get('state')
          
          authWindow.close()
          
          if (!code) {
            reject(new Error('No authorization code received'))
            return
          }
          
          // In production, exchange code for token here
          // For now, create user from provider info
          const user = {
            id: uuidv4(),
            provider,
            providerId: `${provider}-${Date.now()}`,
            name: `${provider.charAt(0).toUpperCase() + provider.slice(1)} User`,
            email: `user@${provider}.com`,
            avatar: undefined,
            accessToken: code,
            createdAt: new Date().toISOString()
          }
          
          resolve(user)
        }
        
        callback({ cancel: false })
      })
      
      authWindow.loadURL(authUrl.toString())
      
      authWindow.on('closed', () => {
        reject(new Error('Auth window was closed'))
      })
    })
  }
  
  // Auth IPC handlers
  ipcMain.handle('auth:loginWithProvider', async (_, provider: string) => {
    try {
      const user = await openOAuthWindow(provider)
      saveUser(user)
      return user
    } catch (error: any) {
      console.error('Auth error:', error)
      throw error
    }
  })
  
  ipcMain.handle('auth:logout', () => {
    clearUser()
    return { success: true }
  })
  
  ipcMain.handle('auth:getUser', () => {
    return loadUser()
  })
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    title: 'MyDesk',
    backgroundColor: '#1a1b2e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(async () => {
  try {
    await initDatabase()
  } catch (err) {
    console.error('Failed to initialize database:', err)
  }

  try {
    await createScheduledDatabaseBackup()
  } catch (err) {
    // Backups should never prevent the user from opening their data.
    console.error('Failed to create database backup:', err)
  }

  startReminderScheduler()

  try {
    setupIPC()
  } catch (err) {
    console.error('Failed to setup IPC:', err)
  }

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  if (reminderTimer) {
    clearInterval(reminderTimer)
    reminderTimer = null
  }
  if (db) {
    db.close()
  }
})
