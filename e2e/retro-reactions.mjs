// Two real browsers on the retro canvas: reacting to a note from its hover bar, seen by everybody.
// Usage: node e2e/retro-reactions.mjs <baseUrl> [screenshotDir]
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const baseUrl = process.argv[2] ?? 'http://127.0.0.1:3000'
const screenshotDir = process.argv[3]
if (screenshotDir) mkdirSync(screenshotDir, { recursive: true })

const browser = await chromium.launch()
const failures = []
const check = (label, ok) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`)
  if (!ok) failures.push(label)
}

try {
  const host = await (
    await browser.newContext({ locale: 'en-US', viewport: { width: 1440, height: 900 } })
  ).newPage()
  const guest = await (
    await browser.newContext({ locale: 'en-US', viewport: { width: 1440, height: 900 } })
  ).newPage()

  await host.goto(baseUrl)
  await host.getByLabel('Your name').fill('Ana')
  await host.getByRole('button', { name: 'Retrospective' }).click()
  await host.getByRole('button', { name: 'Create a retrospective' }).click()
  await host.waitForURL(/\/r\//)

  await guest.goto(host.url())
  await guest.getByLabel('Your name').fill('Bia')
  await guest.getByRole('button', { name: /join/i }).click()
  await guest.getByRole('textbox').first().fill('Deploys got faster')
  await guest.keyboard.press('Enter')

  await host.getByRole('button', { name: /canvas/i }).click()
  const note = host.locator('[data-live-key^="card:"]').first()
  await note.waitFor({ timeout: 10_000 })

  const bar = note.locator('fieldset')
  const barOpacity = () => bar.evaluate((el) => getComputedStyle(el.parentElement).opacity)
  check(
    'the reaction bar is hidden until the pointer is over the note',
    (await barOpacity()) === '0',
  )

  await note.hover()
  await host.waitForTimeout(300)
  check('the reaction bar shows on hover', (await barOpacity()) === '1')
  if (screenshotDir) await host.screenshot({ path: `${screenshotDir}/reactions-hover.png` })

  const first = bar.locator('button').first()
  await first.click()
  await host.waitForTimeout(400)
  check('my reaction is marked as pressed', (await first.getAttribute('aria-pressed')) === 'true')
  check(
    'the note face shows the reaction count',
    (await note.textContent())?.includes('1') === true,
  )

  await guest.getByRole('button', { name: /canvas/i }).click()
  const guestNote = guest.locator('[data-live-key^="card:"]').first()
  await guestNote.waitFor({ timeout: 10_000 })
  check(
    'the guest sees the reaction on the note face',
    (await guestNote.textContent())?.includes('1') === true,
  )
  check(
    'the guest reaction is not pressed, only the host one is',
    (await guestNote.locator('fieldset button').first().getAttribute('aria-pressed')) === 'false',
  )
  if (screenshotDir) await guest.screenshot({ path: `${screenshotDir}/reactions-guest.png` })

  await note.hover()
  await first.click()
  await host.waitForTimeout(400)
  check(
    'clicking again takes the reaction back',
    (await first.getAttribute('aria-pressed')) === 'false',
  )
} catch (error) {
  console.log(`FAIL unexpected: ${error.message.split('\n')[0]}`)
  failures.push('unexpected')
} finally {
  await browser.close()
}

if (failures.length > 0) process.exit(1)
