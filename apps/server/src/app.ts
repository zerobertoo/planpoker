import { existsSync } from 'node:fs'
import { join } from 'node:path'
import fastifyStatic from '@fastify/static'
import Fastify from 'fastify'
import { Server } from 'socket.io'
import { InMemoryRoomStore, type RoomStore } from './rooms/index.ts'
import {
  KeyedMutex,
  newParticipantId,
  newRoomId,
  newToken,
  type PokerServer,
  registerSocketHandlers,
  runMaintenance,
  type SocketDependencies,
} from './socket/index.ts'

export interface AppOptions {
  store?: RoomStore
  now?: () => number
  // Zero disables the timer; tests call runMaintenance directly.
  maintenanceIntervalMs?: number
  logger?: boolean
  // Built frontend to serve. Omitted in development, where Vite serves the web app.
  webRoot?: string
}

const DEFAULT_MAINTENANCE_INTERVAL_MS = 5_000
const HASHED_ASSETS_DIRECTORY = '/assets/'

export function buildApp(options: AppOptions = {}) {
  const app = Fastify({ logger: options.logger ?? false })
  const io: PokerServer = new Server(app.server, { serveClient: false })

  const dependencies: SocketDependencies = {
    io,
    store: options.store ?? new InMemoryRoomStore(),
    mutex: new KeyedMutex(),
    logger: app.log,
    now: options.now ?? Date.now,
    newRoomId,
    newParticipantId,
    newToken,
  }
  registerSocketHandlers(dependencies)

  app.get('/health', async () => ({ status: 'ok' }))

  if (options.webRoot) {
    if (!existsSync(join(options.webRoot, 'index.html'))) {
      throw new Error(`No built web app found in ${options.webRoot}. Run "pnpm build" first.`)
    }
    app.register(fastifyStatic, {
      root: options.webRoot,
      cacheControl: false,
      setHeaders(response, filePath) {
        const hashed = filePath.replaceAll('\\', '/').includes(HASHED_ASSETS_DIRECTORY)
        response.header(
          'cache-control',
          hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
        )
      },
    })
    // Room links like /r/abc are client routes: anything that is not a file falls back to the SPA.
    app.setNotFoundHandler((request, reply) => {
      const path = request.url.split('?')[0] ?? ''
      const looksLikeFile = /\.[a-z0-9]+$/i.test(path)
      if (request.method !== 'GET' || looksLikeFile || path.startsWith('/socket.io')) {
        return reply.code(404).send({ error: 'Not Found' })
      }
      return reply.sendFile('index.html')
    })
  }

  const intervalMs = options.maintenanceIntervalMs ?? DEFAULT_MAINTENANCE_INTERVAL_MS
  const timer =
    intervalMs > 0
      ? setInterval(() => {
          runMaintenance(dependencies).catch((error: unknown) => {
            app.log.error({ err: error }, 'Maintenance run failed')
          })
        }, intervalMs)
      : undefined
  timer?.unref()

  app.addHook('onClose', async () => {
    clearInterval(timer)
    await io.close()
  })

  return { app, io, runMaintenance: () => runMaintenance(dependencies) }
}
