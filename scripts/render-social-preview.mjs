// Renders the repository social preview (1280x640) from scripts/social-preview.html.
// Usage: node scripts/render-social-preview.mjs [output.png]
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const outputPath = resolve(process.argv[2] ?? 'docs/social-preview.png')
const templateUrl = pathToFileURL(resolve('scripts/social-preview.html')).href

mkdirSync(dirname(outputPath), { recursive: true })

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } })
  await page.goto(templateUrl)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: outputPath })
} finally {
  await browser.close()
}

console.log(`Saved ${outputPath}`)
