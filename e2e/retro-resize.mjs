// Two real browsers on the retro canvas: the facilitator resizes a note and the guest sees it.
// Usage: node e2e/retro-resize.mjs <baseUrl> [screenshotDir]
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

async function noteBox(page) {
  return page.locator('[data-live-key^="card:"]').first().boundingBox()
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
  await host.locator('[data-live-key^="card:"]').first().waitFor({ timeout: 10_000 })
  if (screenshotDir) await host.screenshot({ path: `${screenshotDir}/before.png` })

  const before = await noteBox(host)
  const handle = host.getByRole('button', { name: /Resize card/ }).first()
  const handleBox = await handle.boundingBox()
  if (!before || !handleBox) throw new Error('note or handle not found')

  await host.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
  await host.mouse.down()
  await host.mouse.move(handleBox.x + 120, handleBox.y + 90, { steps: 8 })
  await host.mouse.up()

  await host.waitForTimeout(400)
  const after = await noteBox(host)
  check('the note grew when the handle was dragged', after.width > before.width + 40)
  check('the note grew in height too', after.height > before.height + 30)
  if (screenshotDir) await host.screenshot({ path: `${screenshotDir}/after-host.png` })

  await guest.getByRole('button', { name: /canvas/i }).click()
  await guest.locator('[data-live-key^="card:"]').first().waitFor({ timeout: 10_000 })
  const seenByGuest = await noteBox(guest)
  check('the guest sees the same enlarged note', seenByGuest.width > before.width + 40)
  check(
    'the guest gets no resize handle while only the facilitator arranges',
    (await guest.getByRole('button', { name: /Resize card/ }).count()) === 0,
  )
  if (screenshotDir) await guest.screenshot({ path: `${screenshotDir}/after-guest.png` })
} catch (error) {
  console.log(`FAIL unexpected: ${error.message.split('\n')[0]}`)
  failures.push('unexpected')
} finally {
  await browser.close()
}

if (failures.length > 0) process.exit(1)
