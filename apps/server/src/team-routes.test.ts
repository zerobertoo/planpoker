import { afterEach, describe, expect, it } from 'vitest'
import { buildApp } from './app.ts'

const apps: ReturnType<typeof buildApp>['app'][] = []
afterEach(async () => {
  for (const app of apps.splice(0)) await app.close()
})

async function setup() {
  const { app } = buildApp({ maintenanceIntervalMs: 0 })
  apps.push(app)
  const created = await app.inject({ method: 'POST', url: '/api/teams' })
  return { app, ...(created.json() as { inviteSecret: string; adminSecret: string }) }
}

describe('team routes', () => {
  it('lets the invite link read but not change the roster', async () => {
    const { app, inviteSecret, adminSecret } = await setup()
    const add = await app.inject({
      method: 'POST',
      url: `/api/teams/admin/${adminSecret}/roster`,
      payload: { name: 'Ana' },
    })
    expect(add.statusCode).toBe(200)
    const read = await app.inject({ method: 'GET', url: `/api/teams/invite/${inviteSecret}` })
    expect(read.json().roster).toEqual(['Ana'])
    const forged = await app.inject({
      method: 'POST',
      url: `/api/teams/admin/${inviteSecret}/roster`,
      payload: { name: 'Eve' },
    })
    expect(forged.statusCode).toBe(404)
  })

  it('draws, then stops honoring a rotated invite link', async () => {
    const { app, inviteSecret, adminSecret } = await setup()
    await app.inject({
      method: 'POST',
      url: `/api/teams/admin/${adminSecret}/roster`,
      payload: { name: 'Ana' },
    })
    const draw = await app.inject({ method: 'POST', url: `/api/teams/admin/${adminSecret}/draw` })
    expect(draw.json().chooser).toBe('Ana')
    await app.inject({ method: 'POST', url: `/api/teams/admin/${adminSecret}/rotate-invite` })
    const old = await app.inject({ method: 'GET', url: `/api/teams/invite/${inviteSecret}` })
    expect(old.statusCode).toBe(404)
  })

  it('answers 404 for unknown secrets and 400 for a bad name', async () => {
    const { app, adminSecret } = await setup()
    expect((await app.inject({ method: 'GET', url: '/api/teams/admin/nope' })).statusCode).toBe(404)
    const bad = await app.inject({
      method: 'POST',
      url: `/api/teams/admin/${adminSecret}/roster`,
      payload: { name: 42 },
    })
    expect(bad.statusCode).toBe(400)
  })
})
