// Screenshots of the retro canvas in light and dark, English and Portuguese, on three widths.
// One room per language and theme: the server limits how many rooms one address may create.
// Usage: node e2e/retro-capture.mjs <baseUrl> <outputDir>
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const baseUrl = process.argv[2] ?? 'http://127.0.0.1:3000'
const outputDir = process.argv[3] ?? 'retro-shots'
mkdirSync(outputDir, { recursive: true })

const WIDTHS = [
  { name: '390', width: 390, height: 844 },
  { name: '800', width: 800, height: 900 },
  { name: '1872', width: 1872, height: 1000 },
]
const LOCALES = [
  { locale: 'en-US', name: 'Your name', create: 'Retrospective', go: 'Create a retrospective' },
  { locale: 'pt-BR', name: 'Seu nome', create: 'Retrospectiva', go: 'Criar uma retrospectiva' },
]

const browser = await chromium.launch()
try {
  for (const { locale, name, create, go } of LOCALES) {
    for (const scheme of ['light', 'dark']) {
      const context = await browser.newContext({ locale, colorScheme: scheme })
      const page = await context.newPage()
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(baseUrl)
      await page.getByLabel(name).fill('Ana')
      await page.getByRole('button', { name: create }).click()
      await page.getByRole('button', { name: go }).click()
      await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 15_000 })
      for (const { name: widthName, width, height } of WIDTHS) {
        await page.setViewportSize({ width, height })
        await page.waitForTimeout(500)
        await page.screenshot({ path: `${outputDir}/${locale}-${scheme}-${widthName}.png` })
      }
      await context.close()
    }
  }
} finally {
  await browser.close()
}
