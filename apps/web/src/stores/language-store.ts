import { create } from 'zustand'
import type { Copy } from '../lib/i18n/en.ts'
import { en } from '../lib/i18n/en.ts'
import { type Language, resolveLanguage } from '../lib/i18n/language.ts'
import { ptBR } from '../lib/i18n/pt-br.ts'

const STORAGE_KEY = 'sprintkit:language'

const DICTIONARIES: Record<Language, Copy> = { en, 'pt-BR': ptBR }

function readStoredLanguage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function applyToDocument(language: Language): void {
  document.documentElement.lang = language
}

interface LanguageStore {
  language: Language
  copy: Copy
  setLanguage: (language: Language) => void
}

const initialLanguage = resolveLanguage(readStoredLanguage(), navigator.languages ?? [])
applyToDocument(initialLanguage)

export const useLanguageStore = create<LanguageStore>((set) => ({
  language: initialLanguage,
  copy: DICTIONARIES[initialLanguage],
  setLanguage(language) {
    applyToDocument(language)
    try {
      localStorage.setItem(STORAGE_KEY, language)
    } catch {
      // The choice only lasts for this visit when storage is unavailable.
    }
    set({ language, copy: DICTIONARIES[language] })
  },
}))
