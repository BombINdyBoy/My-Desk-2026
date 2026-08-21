import { create } from 'zustand'
import th from '../../i18n/th.json'
import en from '../../i18n/en.json'

type Language = 'th' | 'en'
type TranslationKeys = typeof th

interface I18nState {
  language: Language
  translations: TranslationKeys
  setLanguage: (lang: Language) => void
  t: (path: string) => string
}

const translations: Record<Language, TranslationKeys> = { th, en }

export const useI18n = create<I18nState>((set, get) => ({
  language: 'th',
  translations: th,
  
  setLanguage: (lang: Language) => {
    set({ language: lang, translations: translations[lang] })
  },
  
  t: (path: string) => {
    const { translations } = get()
    const keys = path.split('.')
    let value: any = translations
    
    for (const key of keys) {
      value = value?.[key]
    }
    
    return value || path
  }
}))

// Helper function for non-hook usage
export function getTranslation(path: string, lang: Language = 'th'): string {
  const keys = path.split('.')
  let value: any = translations[lang]
  
  for (const key of keys) {
    value = value?.[key]
  }
  
  return value || path
}
