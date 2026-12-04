import type { Room, RoomStore } from './types.ts'

export class InMemoryRoomStore implements RoomStore {
  private readonly rooms = new Map<string, Room>()

  async get(id: string): Promise<Room | null> {
    return this.rooms.get(id) ?? null
  }

  async save(room: Room): Promise<void> {
    this.rooms.set(room.id, room)
  }

  async delete(id: string): Promise<void> {
    this.rooms.delete(id)
  }

  async list(): Promise<Room[]> {
    return [...this.rooms.values()]
  }
}
