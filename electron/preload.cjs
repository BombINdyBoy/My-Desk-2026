const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // Records
  records: {
    getAll: () => ipcRenderer.invoke('records:getAll'),
    getById: (id) => ipcRenderer.invoke('records:getById', id),
    create: (record) => ipcRenderer.invoke('records:create', record),
    update: (id, updates) => ipcRenderer.invoke('records:update', id, updates),
    delete: (id) => ipcRenderer.invoke('records:delete', id),
    deleteMultiple: (ids) => ipcRenderer.invoke('records:deleteMultiple', ids),
    getByDateRange: (startDate, endDate) =>
      ipcRenderer.invoke('records:getByDateRange', startDate, endDate)
  },

  challengeEntries: {
    getAll: () => ipcRenderer.invoke('challengeEntries:getAll'),
    getByEvent: (eventId) => ipcRenderer.invoke('challengeEntries:getByEvent', eventId),
    upsert: (entry) => ipcRenderer.invoke('challengeEntries:upsert', entry),
    delete: (id) => ipcRenderer.invoke('challengeEntries:delete', id)
  },

  customCategories: {
    getAll: () => ipcRenderer.invoke('customCategories:getAll'),
    create: (category) => ipcRenderer.invoke('customCategories:create', category),
    update: (id, updates) => ipcRenderer.invoke('customCategories:update', id, updates),
    delete: (id) => ipcRenderer.invoke('customCategories:delete', id)
  },

  // Account Books
  accountBooks: {
    getAll: () => ipcRenderer.invoke('accountBooks:getAll'),
    create: (book) => ipcRenderer.invoke('accountBooks:create', book),
    update: (id, updates) => ipcRenderer.invoke('accountBooks:update', id, updates),
    delete: (id) => ipcRenderer.invoke('accountBooks:delete', id)
  },

  // Settings
  settings: {
    get: (key) => ipcRenderer.invoke('settings:get', key),
    set: (key, value) => ipcRenderer.invoke('settings:set', key, value)
  },

  data: {
    exportJson: () => ipcRenderer.invoke('data:exportJson'),
    exportRecordsCsv: () => ipcRenderer.invoke('data:exportRecordsCsv'),
    import: () => ipcRenderer.invoke('data:import'),
    exportICal: () => ipcRenderer.invoke('data:exportICal'),
    importICal: () => ipcRenderer.invoke('data:importICal')
  },

  // Notifications
  notifications: {
    show: (options) => ipcRenderer.invoke('notifications:show', options)
  },

  // Auth
  auth: {
    loginWithProvider: (provider) => ipcRenderer.invoke('auth:loginWithProvider', provider),
    logout: () => ipcRenderer.invoke('auth:logout'),
    getUser: () => ipcRenderer.invoke('auth:getUser')
  }
})
