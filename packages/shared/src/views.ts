import type { Deck } from './decks.ts'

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

interface RoomViewBase {
  id: string
  deck: Deck
  round: number
  facilitatorId: string
  participants: ParticipantView[]
  viewerId: string
  viewerVote: string | null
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
