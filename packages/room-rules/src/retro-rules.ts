import {
  MAX_RETRO_CARD_LENGTH,
  MAX_RETRO_CARDS_PER_PARTICIPANT,
  MAX_RETRO_CARDS_PER_ROOM,
  parseSongUrl,
  RETRO_COLUMNS,
  RETRO_STAGES,
  type RetroColumn,
  type RetroStage,
} from '@sprintkit/shared'
import type { Participant, RetroCard, RetroRoom, Room, RuleResult } from './types.ts'

const failure = (
  error: 'WRONG_MODE' | 'FORBIDDEN' | 'INVALID_PHASE' | 'INVALID_PAYLOAD' | 'ROOM_FULL',
) => ({ ok: false, error }) as const

export interface CreateRetroRoomInput {
  roomId: string
  facilitatorName: string
  facilitatorId: string
  facilitatorToken: string
  now: number
}

export interface AddRetroCardInput {
  cardId: string
  column: RetroColumn
  text: string
  anonymous: boolean
  now: number
}

export function createRetroRoom(input: CreateRetroRoomInput): RetroRoom {
  const facilitator: Participant = {
    id: input.facilitatorId,
    token: input.facilitatorToken,
    name: input.facilitatorName,
    connected: true,
    joinedAt: input.now,
    disconnectedAt: null,
  }
  return {
    id: input.roomId,
    kind: 'retro',
    locked: false,
    bannedTokens: [],
    facilitatorId: facilitator.id,
    participants: { [facilitator.id]: facilitator },
    timer: null,
    emptySince: null,
    stage: 'writing',
    cards: [],
    song: null,
    picks: {},
  }
}

function isValidText(text: string): boolean {
  return text.length > 0 && text.length <= MAX_RETRO_CARD_LENGTH
}

export function addRetroCard(
  room: Room,
  participantId: string,
  input: AddRetroCardInput,
): RuleResult<Room> {
  if (room.kind !== 'retro') return failure('WRONG_MODE')
  const author = room.participants[participantId]
  if (!author) return failure('FORBIDDEN')
  if (room.stage !== 'writing') return failure('INVALID_PHASE')

  const text = input.text.trim()
  if (!isValidText(text) || !RETRO_COLUMNS.includes(input.column)) {
    return failure('INVALID_PAYLOAD')
  }
  const ownCount = room.cards.filter((card) => card.authorId === participantId).length
  if (
    room.cards.length >= MAX_RETRO_CARDS_PER_ROOM ||
    ownCount >= MAX_RETRO_CARDS_PER_PARTICIPANT
  ) {
    return failure('ROOM_FULL')
  }

  const card: RetroCard = {
    id: input.cardId,
    column: input.column,
    text,
    authorId: participantId,
    authorName: input.anonymous ? null : author.name,
    createdAt: input.now,
  }
  return { ok: true, value: { ...room, cards: [...room.cards, card] } }
}

// Only the author edits, and only while people are still writing.
export function editRetroCard(
  room: Room,
  participantId: string,
  cardId: string,
  newText: string,
): RuleResult<Room> {
  if (room.kind !== 'retro') return failure('WRONG_MODE')
  const card = room.cards.find(({ id }) => id === cardId)
  if (!card) return failure('INVALID_PAYLOAD')
  if (card.authorId !== participantId) return failure('FORBIDDEN')
  if (room.stage !== 'writing') return failure('INVALID_PHASE')

  const text = newText.trim()
  if (!isValidText(text)) return failure('INVALID_PAYLOAD')
  return {
    ok: true,
    value: {
      ...room,
      cards: room.cards.map((existing) =>
        existing.id === cardId ? { ...existing, text } : existing,
      ),
    },
  }
}

// The facilitator can also delete any card, as moderation; the picks on it go away with it.
export function deleteRetroCard(
  room: Room,
  participantId: string,
  cardId: string,
): RuleResult<Room> {
  if (room.kind !== 'retro') return failure('WRONG_MODE')
  const card = room.cards.find(({ id }) => id === cardId)
  if (!card) return failure('INVALID_PAYLOAD')
  if (card.authorId !== participantId && participantId !== room.facilitatorId) {
    return failure('FORBIDDEN')
  }

  const picks = Object.fromEntries(
    Object.entries(room.picks).map(([id, list]) => [
      id,
      list.filter((picked) => picked !== cardId),
    ]),
  )
  return {
    ok: true,
    value: { ...room, cards: room.cards.filter(({ id }) => id !== cardId), picks },
  }
}

export function setRetroStage(
  room: Room,
  participantId: string,
  stage: RetroStage,
): RuleResult<Room> {
  if (room.kind !== 'retro') return failure('WRONG_MODE')
  if (participantId !== room.facilitatorId) return failure('FORBIDDEN')
  if (!RETRO_STAGES.includes(stage)) return failure('INVALID_PAYLOAD')
  return { ok: true, value: { ...room, stage } }
}

// Any participant can set the song (the chosen person pastes it); the facilitator can clear or replace it.
export function setRetroSong(
  room: Room,
  participantId: string,
  input: { url: string | null; title?: string; artist?: string },
): RuleResult<Room> {
  if (room.kind !== 'retro') return failure('WRONG_MODE')
  if (!room.participants[participantId]) return failure('FORBIDDEN')
  if (input.url === null) return { ok: true, value: { ...room, song: null } }
  const parsed = parseSongUrl(input.url)
  if (!parsed.ok) return failure('INVALID_PAYLOAD')
  return {
    ok: true,
    value: {
      ...room,
      song: {
        url: parsed.url,
        host: parsed.host,
        title: input.title || null,
        artist: input.artist || null,
      },
    },
  }
}

// One pick per column: choosing another card in the same column replaces the previous one.
export function pickRetroCard(
  room: Room,
  participantId: string,
  cardId: string,
  picked: boolean,
): RuleResult<Room> {
  if (room.kind !== 'retro') return failure('WRONG_MODE')
  if (!room.participants[participantId]) return failure('FORBIDDEN')
  if (room.stage !== 'discussing') return failure('INVALID_PHASE')
  const card = room.cards.find(({ id }) => id === cardId)
  if (!card) return failure('INVALID_PAYLOAD')

  const columnOf = new Map(room.cards.map((existing) => [existing.id, existing.column]))
  const current = room.picks[participantId] ?? []
  const next = picked
    ? [...current.filter((id) => columnOf.get(id) !== card.column), cardId]
    : current.filter((id) => id !== cardId)
  return { ok: true, value: { ...room, picks: { ...room.picks, [participantId]: next } } }
}
