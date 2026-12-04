import {
  isRoomExpired,
  promoteFacilitatorIfAbsent,
  pruneAbsentParticipants,
} from '@planpoker/room-rules'
import { broadcastRoomState } from './broadcast.ts'
import type { SocketDependencies } from './types.ts'

// Time-driven rules (facilitator handover, room expiration) run here because the pure rules only receive a clock.
export async function runMaintenance(dependencies: SocketDependencies): Promise<void> {
  const { io, store, mutex, now, limits } = dependencies
  const currentTime = now()
  limits.createRoomLimiter.sweep()
  limits.eventLimiter.sweep()

  for (const { id } of await store.list()) {
    await mutex.run(id, async () => {
      const room = await store.get(id)
      if (!room) return

      if (isRoomExpired(room, currentTime)) {
        await store.delete(id)
        return
      }

      const updated = pruneAbsentParticipants(
        promoteFacilitatorIfAbsent(room, currentTime),
        currentTime,
      )
      if (updated === room) return
      await store.save(updated)
      await broadcastRoomState(io, updated)
    })
  }
}
