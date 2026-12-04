import type { Language } from './i18n/language.ts'

export const RETRO_TEMPLATE_IDS = [
  'went-well',
  'start-stop-continue',
  'four-ls',
  'mad-sad-glad',
] as const

export type RetroTemplateId = (typeof RETRO_TEMPLATE_IDS)[number]

export const DEFAULT_RETRO_TEMPLATE_ID: RetroTemplateId = 'went-well'

interface RetroTemplate {
  id: RetroTemplateId
  titles: Record<Language, string[]>
}

// Only a starting point offered in the interface language: once chosen, the titles are plain editable text.
export const RETRO_TEMPLATES: RetroTemplate[] = [
  {
    id: 'went-well',
    titles: {
      en: ['What went well', 'What can improve'],
      'pt-BR': ['O que foi bom', 'O que pode melhorar'],
    },
  },
  {
    id: 'start-stop-continue',
    titles: {
      en: ['Start', 'Stop', 'Continue'],
      'pt-BR': ['Começar', 'Parar', 'Continuar'],
    },
  },
  {
    id: 'four-ls',
    titles: {
      en: ['Liked', 'Learned', 'Lacked', 'Longed for'],
      'pt-BR': ['Gostei', 'Aprendi', 'Faltou', 'Desejei'],
    },
  },
  {
    id: 'mad-sad-glad',
    titles: {
      en: ['Mad', 'Sad', 'Glad'],
      'pt-BR': ['Bravo', 'Triste', 'Feliz'],
    },
  },
]

export function retroTemplateTitles(id: RetroTemplateId, language: Language): string[] {
  const template = RETRO_TEMPLATES.find((candidate) => candidate.id === id)
  return [...(template?.titles[language] ?? [])]
}
