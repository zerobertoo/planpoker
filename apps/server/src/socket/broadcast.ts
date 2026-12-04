import { type Room, toRoomView } from '@sprintkit/room-rules'
import type { PokerServer } from './types.ts'

// Each client gets its own filtered view, never a shared payload.
export async function broadcastRoomState(
  io: PokerServer,
  room: Room,
  now: () => number,
): Promise<void> {
  const sockets = await io.in(room.id).fetchSockets()
  const currentTime = now()
  for (const socket of sockets) {
    const session = socket.data.session
    if (session) socket.emit('room:state', toRoomView(room, session.participantId, currentTime))
  }
}
