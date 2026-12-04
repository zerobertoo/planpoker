import type { Deck } from './decks.ts'

export const ROOM_KINDS = ['poker'] as const
export type RoomKind = (typeof ROOM_KINDS)[number]

export type Phase = 'voting' | 'revealed'

export interface ParticipantView {
  id: string
  name: string
  connected: boolean
  joinedAt: number
  hasVoted: boolean
}

export interface DistributionEntry {
  card: string
  count: number
}

export interface RoundResults {
  distribution: DistributionEntry[]
  // Null when the deck has no numeric meaning (T-shirt) or no numeric vote was cast.
  average: number | null
  median: number | null
  consensus: boolean
}

// The client counts down to endsAt, correcting its own clock with the difference to serverNow.
export interface TimerView {
  durationMs: number
  endsAt: number
  serverNow: number
}

interface RoomViewBase {
  id: string
  kind: 'poker'
  // Closed to newcomers; people who are already in, or who return with their token, are not affected.
  locked: boolean
  deck: Deck
  cards: string[]
  round: number
  facilitatorId: string
  participants: ParticipantView[]
  viewerId: string
  viewerVote: string | null
  timer: TimerView | null
}

export interface VotingRoomView extends RoomViewBase {
  phase: 'voting'
}

// Only a revealed room carries every vote and the round results.
export interface RevealedRoomView extends RoomViewBase {
  phase: 'revealed'
  votes: Record<string, string>
  results: RoundResults
}

export type RoomView = VotingRoomView | RevealedRoomView
