// Captures the notes mid-gesture (lifted while dragged, reaction bar open) to judge the feel by eye.
// Usage: node e2e/retro-feel.mjs <baseUrl> <outputDir>
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const baseUrl = process.argv[2] ?? 'http://127.0.0.1:3000'
const outputDir = process.argv[3] ?? 'retro-shots'
mkdirSync(outputDir, { recursive: true })

const browser = await chromium.launch()
try {
  for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({
      locale: 'en-US',
      colorScheme: scheme,
      viewport: { width: 1440, height: 900 },
    })
    const page = await context.newPage()
    await page.goto(baseUrl)
    await page.getByLabel('Your name').fill('Ana')
    await page.getByRole('button', { name: 'Retrospective' }).click()
    await page.getByRole('button', { name: 'Create a retrospective' }).click()
    await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 15_000 })

    const composer = page.getByRole('textbox').first()
    for (const [index, text] of [
      'Deploys got faster',
      'Reviews take too long',
      'Great pairing sessions',
    ].entries()) {
      await composer.click()
      await composer.pressSequentially(text, { delay: 5 })
      await page.keyboard.press('Enter')
      await page.locator('[data-live-key^="card:"]').nth(index).waitFor({ timeout: 10_000 })
    }
    await page.waitForTimeout(500)

    const first = page.locator('[data-live-key^="card:"]').first()
    await first.hover()
    await page.waitForTimeout(300)
    await first.locator('fieldset button').first().click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: `${outputDir}/feel-${scheme}-reactions.png` })

    const grip = page.getByRole('button', { name: /Move card/ }).nth(1)
    const box = await grip.boundingBox()
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + 240, box.y + 120, { steps: 8 })
      await page.waitForTimeout(250)
      await page.screenshot({ path: `${outputDir}/feel-${scheme}-dragging.png` })
      await page.mouse.up()
    }
    await context.close()
  }
} finally {
  await browser.close()
}
