import { DECK_CARDS, type PresetDeck } from '@sprintkit/shared'
import { createRoom, joinRoom } from './room-rules.ts'
import type { Room, RuleResult } from './types.ts'

export function expectOk<Value>(result: RuleResult<Value>): Value {
  if (!result.ok) throw new Error(`Expected ok result, got ${result.error}`)
  return result.value
}

export function buildRoom(deck: PresetDeck = 'fibonacci', now = 1000): Room {
  return createRoom({
    roomId: 'room-1',
    deck,
    cards: DECK_CARDS[deck],
    facilitatorName: 'Ana',
    facilitatorId: 'p1',
    facilitatorToken: 't1',
    now,
  })
}

export function addParticipant(room: Room, name: string, id: string, now: number): Room {
  return expectOk(joinRoom(room, { name, participantId: id, newToken: `t-${id}`, now })).room
}
