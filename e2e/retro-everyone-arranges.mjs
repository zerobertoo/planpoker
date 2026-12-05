// Two real browsers: the guest drags a note and the host sees it move, with no setup by the host.
// Usage: node e2e/retro-everyone-arranges.mjs <baseUrl> [screenshotDir]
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

const firstNote = (page) => page.locator('[data-live-key^="card:"]').first()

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
  await guest.getByRole('button', { name: /canvas/i }).click()
  await firstNote(host).waitFor({ timeout: 10_000 })
  await firstNote(guest).waitFor({ timeout: 10_000 })

  const grip = guest.getByRole('button', { name: /Move card/ }).first()
  check('the guest gets a drag handle without the host changing anything', (await grip.count()) > 0)

  const before = await firstNote(host).boundingBox()
  const gripBox = await grip.boundingBox()
  if (!before || !gripBox) throw new Error('note or handle not found')
  await guest.mouse.move(gripBox.x + gripBox.width / 2, gripBox.y + gripBox.height / 2)
  await guest.mouse.down()
  await guest.mouse.move(gripBox.x + 260, gripBox.y + 140, { steps: 10 })
  await guest.mouse.up()

  await host.waitForTimeout(600)
  const after = await firstNote(host).boundingBox()
  check('the host sees the note where the guest dropped it', after.x > before.x + 100)
  if (screenshotDir) await host.screenshot({ path: `${screenshotDir}/everyone-host.png` })

  await host.getByRole('button', { name: 'Room', exact: true }).click()
  const cursorsSwitch = host.getByRole('switch', { name: /cursors/i })
  check(
    'the host can switch cursors on while everyone arranges',
    (await cursorsSwitch.isEnabled()) &&
      (await cursorsSwitch.getAttribute('aria-checked')) === 'false',
  )
  if (screenshotDir) await host.screenshot({ path: `${screenshotDir}/everyone-menu.png` })
} catch (error) {
  console.log(`FAIL unexpected: ${error.message.split('\n')[0]}`)
  failures.push('unexpected')
} finally {
  await browser.close()
}

if (failures.length > 0) process.exit(1)
