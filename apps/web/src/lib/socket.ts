import type { ClientToServerEvents, ServerToClientEvents } from '@sprintkit/shared'
import { io, type Socket } from 'socket.io-client'

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>

// Same origin: Vite proxies /socket.io in development and Fastify serves it in production.
export const socket: AppSocket = io({ autoConnect: false })

export function ensureConnected(): Promise<void> {
  if (socket.connected) return Promise.resolve()

  return new Promise((resolve, reject) => {
    const onConnect = () => {
      socket.off('connect_error', onError)
      resolve()
    }
    const onError = (error: Error) => {
      socket.off('connect', onConnect)
      reject(error)
    }
    socket.once('connect', onConnect)
    socket.once('connect_error', onError)
    socket.connect()
  })
}
