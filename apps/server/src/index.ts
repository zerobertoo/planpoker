import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildApp } from './app.ts'

const port = Number(process.env.PORT ?? 3000)
const host = process.env.HOST ?? '0.0.0.0'

// In a container WEB_DIST_DIR points at the built frontend; locally it is found next to the monorepo apps.
const webRoot = resolve(process.env.WEB_DIST_DIR ?? resolve(import.meta.dirname, '../../web/dist'))

const { app } = buildApp({
  logger: true,
  webRoot: existsSync(webRoot) ? webRoot : undefined,
  publicUrl: process.env.PUBLIC_URL,
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    app.close().finally(() => process.exit(0))
  })
}

await app.listen({ port, host })
