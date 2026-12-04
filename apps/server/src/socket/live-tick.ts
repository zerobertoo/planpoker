import { cursorsActive } from '@sprintkit/room-rules'
import type { SocketDependencies } from './types.ts'

/**
 * One batched frame per room per tick, built for each connection on its own (nobody gets their own
 * cursor back). Volatile: a frame that cannot be sent right now is dropped, never queued.
 */
export async function runLiveTick(dependencies: SocketDependencies): Promise<void> {
  const { io, store, live, now } = dependencies
  live.sweep(now())
  for (const roomId of live.takeDirtyRooms()) {
    const room = await store.get(roomId)
    if (room?.kind !== 'retro') {
      live.dropRoom(roomId)
      continue
    }
    if (!cursorsActive(room)) live.clearCursors(roomId)
    const options = {
      showCursors: cursorsActive(room),
      knownParticipants: (id: string) => Boolean(room.participants[id]),
    }
    for (const socket of await io.in(roomId).fetchSockets()) {
      const participantId = socket.data.session?.participantId
      if (!participantId || !room.participants[participantId]) continue
      io.to(socket.id).volatile.emit('retro:live', live.frameFor(roomId, participantId, options))
    }
  }
}
