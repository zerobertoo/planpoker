import type { Deck, ErrorCode, Phase, RoomKind } from '@sprintkit/shared'

export interface Participant {
  id: string
  token: string
  name: string
  connected: boolean
  joinedAt: number
  // Needed to apply the 60 s facilitator absence rule.
  disconnectedAt: number | null
}

export interface RoundTimer {
  durationMs: number
  endsAt: number
}

export interface Room {
  id: string
  kind: RoomKind
  locked: boolean
  // Tokens of removed participants: a returning tab with one of them is refused instead of silently rejoining.
  bannedTokens: string[]
  deck: Deck
  // The cards in play, fixed at creation: a preset's list or the facilitator's own.
  cards: string[]
  phase: Phase
  round: number
  facilitatorId: string
  participants: Record<string, Participant>
  votes: Record<string, string>
  timer: RoundTimer | null
  emptySince: number | null
}

export interface RoomStore {
  get(id: string): Promise<Room | null>
  save(room: Room): Promise<void>
  delete(id: string): Promise<void>
  list(): Promise<Room[]>
}

export type RuleResult<Value> = { ok: true; value: Value } | { ok: false; error: ErrorCode }
