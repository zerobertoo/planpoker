import { Languages } from 'lucide-react'
import { useCopy, useLanguage } from '../../hooks/use-copy.ts'
import { LANGUAGE_NAMES, LANGUAGES } from '../../lib/i18n/language.ts'
import { useLanguageStore } from '../../stores/language-store.ts'

export function LanguageSwitcher() {
  const copy = useCopy()
  const language = useLanguage()
  const setLanguage = useLanguageStore((state) => state.setLanguage)

  return (
    <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border-strong bg-surface px-3 text-[0.8125rem] font-medium hover:bg-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
      <Languages className="size-4" aria-hidden="true" />
      <span className="sr-only">{copy.language.label}</span>
      <select
        className="cursor-pointer appearance-none bg-transparent pr-1 outline-none"
        value={language}
        onChange={(event) => {
          const next = LANGUAGES.find((candidate) => candidate === event.target.value)
          if (next) setLanguage(next)
        }}
      >
        {LANGUAGES.map((option) => (
          <option key={option} value={option} lang={option}>
            {LANGUAGE_NAMES[option]}
          </option>
        ))}
      </select>
    </label>
  )
}
