import { useLanguageStore } from '../stores/language-store.ts'

export function useCopy() {
  return useLanguageStore((state) => state.copy)
}

export function useLanguage() {
  return useLanguageStore((state) => state.language)
}
