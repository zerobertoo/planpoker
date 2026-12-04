import {
  type Ack,
  type CreateRoomPayload,
  castVotePayloadSchema,
  createRoomPayloadSchema,
  type ErrorCode,
  joinRoomPayloadSchema,
  type Session,
} from '@planpoker/shared'
import {
  castVote,
  createRoom,
  disconnectParticipant,
  joinRoom,
  type Room,
  type RuleResult,
  resetRound,
  revealRound,
} from '../rooms/index.ts'
import { broadcastRoomState } from './broadcast.ts'
import type { PokerSocket, SocketDependencies } from './types.ts'

const fail = (error: ErrorCode) => ({ ok: false, error }) as const

export function registerSocketHandlers(dependencies: SocketDependencies): void {
  const { io, store, mutex, logger, now } = dependencies
  // The session is only set after async work, so a second create/join on the same socket must be refused meanwhile.
  const socketsEntering = new WeakSet<PokerSocket>()

  async function enterOnce(
    socket: PokerSocket,
    enter: () => Promise<Ack<Session>>,
  ): Promise<Ack<Session>> {
    if (socket.data.session || socketsEntering.has(socket)) return fail('FORBIDDEN')
    socketsEntering.add(socket)
    try {
      return await enter()
    } finally {
      socketsEntering.delete(socket)
    }
  }

  async function createRoomForSocket(socket: PokerSocket, payload: unknown): Promise<Ack<Session>> {
    const parsed = createRoomPayloadSchema.safeParse(payload)
    if (!parsed.success) return fail('INVALID_PAYLOAD')

    return enterOnce(socket, () => createAndAttach(socket, parsed.data))
  }

  async function createAndAttach(
    socket: PokerSocket,
    payload: CreateRoomPayload,
  ): Promise<Ack<Session>> {
    const room = createRoom({
      roomId: dependencies.newRoomId(),
      deck: payload.deck,
      facilitatorName: payload.name,
      facilitatorId: dependencies.newParticipantId(),
      facilitatorToken: dependencies.newToken(),
      now: now(),
    })
    await store.save(room)

    const facilitator = room.participants[room.facilitatorId]
    if (!facilitator) throw new Error('Created room has no facilitator')
    return attachSocket(socket, room, facilitator.id, facilitator.token)
  }

  async function joinRoomForSocket(socket: PokerSocket, payload: unknown): Promise<Ack<Session>> {
    const parsed = joinRoomPayloadSchema.safeParse(payload)
    if (!parsed.success) return fail('INVALID_PAYLOAD')

    const { roomId, name, token } = parsed.data
    return enterOnce(socket, () =>
      mutex.run(roomId, async () => {
        const room = await store.get(roomId)
        if (!room) return fail('ROOM_NOT_FOUND')

        const outcome = joinRoom(room, {
          name,
          token,
          participantId: dependencies.newParticipantId(),
          newToken: dependencies.newToken(),
          now: now(),
        })
        if (!outcome.ok) return fail(outcome.error)

        await store.save(outcome.value.room)
        return attachSocket(
          socket,
          outcome.value.room,
          outcome.value.participantId,
          outcome.value.token,
        )
      }),
    )
  }

  async function attachSocket(
    socket: PokerSocket,
    room: Room,
    participantId: string,
    token: string,
  ): Promise<Ack<Session>> {
    socket.data.session = { roomId: room.id, participantId }
    await socket.join(room.id)

    // The socket may have dropped while this join was queued; its disconnect ran before it had a session.
    if (!socket.connected) {
      const left = disconnectParticipant(room, participantId, now())
      await store.save(left)
      await broadcastRoomState(io, left)
      return fail('FORBIDDEN')
    }

    await broadcastRoomState(io, room)
    return { ok: true, data: { roomId: room.id, participantId, token } }
  }

  async function applyRule(
    socket: PokerSocket,
    rule: (room: Room, participantId: string) => RuleResult<Room>,
  ): Promise<Ack> {
    const session = socket.data.session
    if (!session) return fail('FORBIDDEN')

    return mutex.run(session.roomId, async () => {
      const room = await store.get(session.roomId)
      if (!room) return fail('ROOM_NOT_FOUND')

      const result = rule(room, session.participantId)
      if (!result.ok) return fail(result.error)

      await store.save(result.value)
      await broadcastRoomState(io, result.value)
      return { ok: true }
    })
  }

  async function releaseSocket(socket: PokerSocket): Promise<void> {
    const session = socket.data.session
    if (!session) return

    await mutex.run(session.roomId, async () => {
      // The same participant may have another tab open; only the last socket marks them disconnected.
      const remaining = await io.in(session.roomId).fetchSockets()
      if (remaining.some((other) => other.data.session?.participantId === session.participantId)) {
        return
      }

      const room = await store.get(session.roomId)
      if (!room) return
      const updated = disconnectParticipant(room, session.participantId, now())
      if (updated === room) return

      await store.save(updated)
      await broadcastRoomState(io, updated)
    })
  }

  // Never lets a thrown error escape: an unhandled rejection would take the whole server down.
  function respond<Result extends Ack<Session> | Ack>(
    ack: unknown,
    work: () => Promise<Result>,
  ): void {
    if (typeof ack !== 'function') return
    work().then(
      (result) => ack(result),
      (error: unknown) => {
        logger.error({ err: error }, 'Socket handler failed')
        ack(fail('INVALID_PAYLOAD'))
      },
    )
  }

  io.on('connection', (socket) => {
    socket.on('room:create', (payload, ack) =>
      respond(ack, () => createRoomForSocket(socket, payload)),
    )
    socket.on('room:join', (payload, ack) => respond(ack, () => joinRoomForSocket(socket, payload)))
    socket.on('vote:cast', (payload, ack) =>
      respond(ack, async () => {
        const parsed = castVotePayloadSchema.safeParse(payload)
        if (!parsed.success) return fail('INVALID_PAYLOAD')
        return applyRule(socket, (room, participantId) =>
          castVote(room, participantId, parsed.data.card),
        )
      }),
    )
    socket.on('round:reveal', (ack) => respond(ack, () => applyRule(socket, revealRound)))
    socket.on('round:reset', (ack) => respond(ack, () => applyRule(socket, resetRound)))
    socket.on('disconnect', () => {
      releaseSocket(socket).catch((error: unknown) => {
        logger.error({ err: error }, 'Failed to release socket')
      })
    })
  })
}
