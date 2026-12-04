import { MAX_RETRO_COLUMN_TITLE_LENGTH, MAX_RETRO_COLUMNS } from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import { LANGUAGES } from './i18n/language.ts'
import {
  DEFAULT_RETRO_TEMPLATE_ID,
  RETRO_TEMPLATES,
  retroTemplateTitles,
} from './retro-templates.ts'

describe('retro templates', () => {
  it('have unique ids and include the default one', () => {
    const ids = RETRO_TEMPLATES.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain(DEFAULT_RETRO_TEMPLATE_ID)
  })

  it('offer valid column titles in every interface language', () => {
    for (const template of RETRO_TEMPLATES) {
      for (const language of LANGUAGES) {
        const titles = retroTemplateTitles(template.id, language)
        expect(titles.length).toBeGreaterThan(0)
        expect(titles.length).toBeLessThanOrEqual(MAX_RETRO_COLUMNS)
        for (const title of titles) {
          expect(title.trim()).toBe(title)
          expect(title.length).toBeGreaterThan(0)
          expect(title.length).toBeLessThanOrEqual(MAX_RETRO_COLUMN_TITLE_LENGTH)
        }
      }
    }
  })

  it('give every language the same number of columns', () => {
    for (const template of RETRO_TEMPLATES) {
      const counts = LANGUAGES.map((language) => retroTemplateTitles(template.id, language).length)
      expect(new Set(counts).size).toBe(1)
    }
  })
})
