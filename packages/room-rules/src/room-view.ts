import type { ParticipantView, RoomView } from '@sprintkit/shared'
import { calculateResults } from './results.ts'
import type { Room } from './types.ts'

// The only place a Room becomes something a client may see: no tokens, and no vote values before the reveal.
export function toRoomView(room: Room, viewerId: string, now: number): RoomView {
  const participants: ParticipantView[] = Object.values(room.participants)
    .sort((first, second) => first.joinedAt - second.joinedAt)
    .map((participant) => ({
      id: participant.id,
      name: participant.name,
      connected: participant.connected,
      joinedAt: participant.joinedAt,
      hasVoted: participant.id in room.votes,
    }))

  const base = {
    id: room.id,
    kind: room.kind,
    locked: room.locked,
    deck: room.deck,
    cards: room.cards,
    round: room.round,
    facilitatorId: room.facilitatorId,
    participants,
    viewerId,
    viewerVote: room.votes[viewerId] ?? null,
    timer: room.timer ? { ...room.timer, serverNow: now } : null,
  }

  if (room.phase === 'voting') return { ...base, phase: 'voting' }
  return {
    ...base,
    phase: 'revealed',
    votes: { ...room.votes },
    results: calculateResults(room.cards, room.votes),
  }
}
