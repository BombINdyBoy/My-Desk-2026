export {}

declare global {
  interface Window {
    electronAPI?: {
      records: {
        getAll: () => Promise<any[]>
        getById: (id: string) => Promise<any>
        create: (record: any) => Promise<any>
        update: (id: string, updates: any) => Promise<any>
        delete: (id: string) => Promise<any>
        deleteMultiple: (ids: string[]) => Promise<any>
        getByDateRange: (startDate: string, endDate: string) => Promise<any[]>
      }
      challengeEntries: {
        getAll: () => Promise<any[]>
        getByEvent: (eventId: string) => Promise<any[]>
        upsert: (entry: any) => Promise<any>
        delete: (id: string) => Promise<any>
      }
      customCategories: {
        getAll: () => Promise<any[]>
        create: (category: any) => Promise<any>
        update: (id: string, updates: any) => Promise<any>
        delete: (id: string) => Promise<any>
      }
      accountBooks: {
        getAll: () => Promise<any[]>
        create: (book: any) => Promise<any>
        update: (id: string, updates: any) => Promise<any>
        delete: (id: string) => Promise<any>
      }
      settings: {
        get: (key: string) => Promise<string | undefined>
        set: (key: string, value: string) => Promise<void>
      }
      data: {
        exportJson: () => Promise<{ canceled: boolean; filePath?: string }>
        exportRecordsCsv: () => Promise<{ canceled: boolean; filePath?: string }>
        import: () => Promise<{ canceled: boolean; type?: 'json' | 'csv'; imported?: number }>
        exportICal: () => Promise<{ canceled: boolean; filePath?: string; records?: any[] }>
        importICal: () => Promise<{ canceled: boolean; content?: string }>
      }
      notifications: {
        show: (options: { title: string; body: string }) => Promise<void>
      }
      auth: {
        loginWithProvider: (provider: string) => Promise<any>
        logout: () => Promise<void>
        getUser: () => Promise<any>
      }
    }
  }
}
