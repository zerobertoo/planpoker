import { describe, expect, it } from 'vitest'
import { InMemoryRoomStore } from './in-memory-room-store.ts'
import { buildRoom } from './room-fixtures.ts'

describe('InMemoryRoomStore', () => {
  it('returns null for an unknown room', async () => {
    expect(await new InMemoryRoomStore().get('nope')).toBeNull()
  })

  it('saves, replaces, lists and deletes rooms', async () => {
    const store = new InMemoryRoomStore()
    const room = buildRoom()
    await store.save(room)
    expect(await store.get(room.id)).toEqual(room)

    const updated = { ...room, round: 2 }
    await store.save(updated)
    const stored = await store.get(room.id)
    expect(stored?.kind === 'poker' && stored.round).toBe(2)
    expect(await store.list()).toHaveLength(1)

    await store.delete(room.id)
    expect(await store.get(room.id)).toBeNull()
    expect(await store.list()).toEqual([])
  })
})
