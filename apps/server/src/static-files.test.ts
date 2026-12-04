import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from './app.ts'

let webRoot: string
const openApps: Array<ReturnType<typeof buildApp>> = []

beforeEach(() => {
  webRoot = mkdtempSync(join(tmpdir(), 'planpoker-web-'))
  mkdirSync(join(webRoot, 'assets'))
  writeFileSync(join(webRoot, 'index.html'), '<!doctype html><title>PlanPoker</title>')
  writeFileSync(join(webRoot, 'assets', 'app-abc123.js'), 'console.log(1)')
})

afterEach(async () => {
  for (const server of openApps.splice(0)) await server.app.close()
  rmSync(webRoot, { recursive: true, force: true })
})

function startApp() {
  const server = buildApp({ maintenanceIntervalMs: 0, webRoot })
  openApps.push(server)
  return server.app
}

describe('serving the built web app', () => {
  it('serves index.html at the root without caching it', async () => {
    const response = await startApp().inject({ url: '/' })
    expect(response.statusCode).toBe(200)
    expect(response.body).toContain('PlanPoker')
    expect(response.headers['cache-control']).toBe('no-cache')
  })

  it('serves hashed assets as immutable', async () => {
    const response = await startApp().inject({ url: '/assets/app-abc123.js' })
    expect(response.statusCode).toBe(200)
    expect(response.headers['cache-control']).toContain('immutable')
  })

  it('falls back to index.html for client routes such as a room link', async () => {
    const response = await startApp().inject({ url: '/r/some-room-id' })
    expect(response.statusCode).toBe(200)
    expect(response.body).toContain('PlanPoker')
  })

  it('answers 404 for a missing file instead of the app shell', async () => {
    const response = await startApp().inject({ url: '/assets/missing.js' })
    expect(response.statusCode).toBe(404)
  })

  it('keeps /health on the same server', async () => {
    const response = await startApp().inject({ url: '/health' })
    expect(response.json()).toEqual({ status: 'ok' })
  })

  it('refuses to start when the web app was not built', () => {
    expect(() => buildApp({ webRoot: join(webRoot, 'nope') })).toThrow(/pnpm build/)
  })
})
