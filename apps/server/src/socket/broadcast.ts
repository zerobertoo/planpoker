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
    // A removed participant may still hold a connection for a moment; it must not receive the room.
    if (session && room.participants[session.participantId]) {
      socket.emit('room:state', toRoomView(room, session.participantId, currentTime))
    }
  }
}
