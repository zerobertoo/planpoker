import type { ClientToServerEvents, ServerToClientEvents } from '@planpoker/shared'
import type { FastifyBaseLogger } from 'fastify'
import type { Server, Socket } from 'socket.io'
import type { RoomStore } from '../rooms/index.ts'
import type { KeyedMutex } from './keyed-mutex.ts'

export interface SocketData {
  session?: { roomId: string; participantId: string }
}

export type PokerServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>

export type PokerSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>

export interface SocketDependencies {
  io: PokerServer
  store: RoomStore
  mutex: KeyedMutex
  logger: FastifyBaseLogger
  now: () => number
  newRoomId: () => string
  newParticipantId: () => string
  newToken: () => string
}
