import {
  type Deck,
  isCardOfDeck,
  MAX_NAME_LENGTH,
  MAX_PARTICIPANTS_PER_ROOM,
  MAX_TIMER_SECONDS,
  MIN_TIMER_SECONDS,
} from '@sprintkit/shared'
import {
  ABSENT_PARTICIPANT_TTL_MS,
  EMPTY_ROOM_TTL_MS,
  FACILITATOR_ABSENCE_LIMIT_MS,
} from './constants.ts'
import type { Participant, Room, RuleResult } from './types.ts'

export interface CreateRoomInput {
  roomId: string
  deck: Deck
  cards: readonly string[]
  facilitatorName: string
  facilitatorId: string
  facilitatorToken: string
  now: number
}

export interface JoinRoomInput {
  name: string
  token?: string
  participantId: string
  newToken: string
  now: number
}

export interface JoinOutcome {
  room: Room
  participantId: string
  token: string
}

export function createRoom(input: CreateRoomInput): Room {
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
    kind: 'poker',
    locked: false,
    bannedTokens: [],
    deck: input.deck,
    cards: [...input.cards],
    phase: 'voting',
    round: 1,
    facilitatorId: facilitator.id,
    participants: { [facilitator.id]: facilitator },
    votes: {},
    timer: null,
    emptySince: null,
  }
}

// A known token restores the existing identity (and its vote); anything else joins as a new participant.
export function joinRoom(room: Room, input: JoinRoomInput): RuleResult<JoinOutcome> {
  if (input.token && room.bannedTokens.includes(input.token)) {
    return { ok: false, error: 'BANNED' }
  }
  const returning = input.token
    ? Object.values(room.participants).find((participant) => participant.token === input.token)
    : undefined

  if (returning) {
    const reconnected: Participant = { ...returning, connected: true, disconnectedAt: null }
    return {
      ok: true,
      value: {
        room: {
          ...room,
          participants: { ...room.participants, [returning.id]: reconnected },
          emptySince: null,
        },
        participantId: returning.id,
        token: returning.token,
      },
    }
  }

  if (room.locked) return { ok: false, error: 'ROOM_LOCKED' }

  const currentParticipants = Object.values(room.participants)
  // Disconnected people do not hold a seat: someone who lost their token would otherwise fill the room with ghosts.
  const connectedCount = currentParticipants.filter(({ connected }) => connected).length
  if (connectedCount >= MAX_PARTICIPANTS_PER_ROOM) {
    return { ok: false, error: 'ROOM_FULL' }
  }

  const newcomer: Participant = {
    id: input.participantId,
    token: input.newToken,
    name: makeNameUnique(
      input.name,
      currentParticipants.map((participant) => participant.name),
    ),
    connected: true,
    joinedAt: input.now,
    disconnectedAt: null,
  }
  return {
    ok: true,
    value: {
      room: {
        ...room,
        participants: { ...room.participants, [newcomer.id]: newcomer },
        emptySince: null,
      },
      participantId: newcomer.id,
      token: newcomer.token,
    },
  }
}

export function disconnectParticipant(room: Room, participantId: string, now: number): Room {
  const participant = room.participants[participantId]
  if (!participant?.connected) return room

  const participants = {
    ...room.participants,
    [participantId]: { ...participant, connected: false, disconnectedAt: now },
  }
  const nobodyConnected = Object.values(participants).every(({ connected }) => !connected)
  return { ...room, participants, emptySince: nobodyConnected ? now : room.emptySince }
}

export function castVote(room: Room, participantId: string, card: string | null): RuleResult<Room> {
  if (!room.participants[participantId]) return { ok: false, error: 'FORBIDDEN' }
  if (room.phase !== 'voting') return { ok: false, error: 'INVALID_PHASE' }

  if (card === null) {
    const { [participantId]: _removed, ...remainingVotes } = room.votes
    return { ok: true, value: { ...room, votes: remainingVotes } }
  }
  if (!isCardOfDeck(room.cards, card)) return { ok: false, error: 'INVALID_PAYLOAD' }
  return { ok: true, value: { ...room, votes: { ...room.votes, [participantId]: card } } }
}

export function revealRound(room: Room, participantId: string): RuleResult<Room> {
  if (participantId !== room.facilitatorId) return { ok: false, error: 'FORBIDDEN' }
  if (room.phase !== 'voting') return { ok: false, error: 'INVALID_PHASE' }
  return { ok: true, value: { ...room, phase: 'revealed', timer: null } }
}

// Allowed in any phase so the facilitator can also discard a round that is still open.
export function resetRound(room: Room, participantId: string): RuleResult<Room> {
  if (participantId !== room.facilitatorId) return { ok: false, error: 'FORBIDDEN' }
  return {
    ok: true,
    value: { ...room, phase: 'voting', votes: {}, timer: null, round: room.round + 1 },
  }
}

// Restarting while one is running simply replaces it, so "5 min" can be tapped again to start over.
export function startTimer(
  room: Room,
  participantId: string,
  seconds: number,
  now: number,
): RuleResult<Room> {
  if (participantId !== room.facilitatorId) return { ok: false, error: 'FORBIDDEN' }
  if (room.phase !== 'voting') return { ok: false, error: 'INVALID_PHASE' }
  if (!Number.isInteger(seconds) || seconds < MIN_TIMER_SECONDS || seconds > MAX_TIMER_SECONDS) {
    return { ok: false, error: 'INVALID_PAYLOAD' }
  }
  const durationMs = seconds * 1000
  return { ok: true, value: { ...room, timer: { durationMs, endsAt: now + durationMs } } }
}

export function stopTimer(room: Room, participantId: string): RuleResult<Room> {
  if (participantId !== room.facilitatorId) return { ok: false, error: 'FORBIDDEN' }
  return { ok: true, value: { ...room, timer: null } }
}

// The timer only announces the end: it never reveals or locks voting, so the facilitator stays in charge.
export function expireTimerIfDue(room: Room, now: number): Room {
  if (!room.timer || now < room.timer.endsAt) return room
  return { ...room, timer: null }
}

// The target must be someone present: handing the room to a person who left would leave it without a facilitator.
export function transferFacilitator(
  room: Room,
  participantId: string,
  targetId: string,
): RuleResult<Room> {
  if (participantId !== room.facilitatorId) return { ok: false, error: 'FORBIDDEN' }
  const target = room.participants[targetId]
  if (!target?.connected || targetId === participantId)
    return { ok: false, error: 'INVALID_PAYLOAD' }
  return { ok: true, value: { ...room, facilitatorId: targetId } }
}

// Locking only stops newcomers: someone already in, or returning with their token, keeps their place.
export function setRoomLocked(
  room: Room,
  participantId: string,
  locked: boolean,
): RuleResult<Room> {
  if (participantId !== room.facilitatorId) return { ok: false, error: 'FORBIDDEN' }
  return { ok: true, value: { ...room, locked } }
}

// The vote goes with the person, so a removed participant can no longer move the round's result.
export function removeParticipant(
  room: Room,
  participantId: string,
  targetId: string,
): RuleResult<Room> {
  if (participantId !== room.facilitatorId) return { ok: false, error: 'FORBIDDEN' }
  const target = room.participants[targetId]
  if (!target || targetId === participantId) return { ok: false, error: 'INVALID_PAYLOAD' }

  const { [targetId]: _removedParticipant, ...participants } = room.participants
  const { [targetId]: _removedVote, ...votes } = room.votes
  return {
    ok: true,
    value: {
      ...room,
      participants,
      votes,
      bannedTokens: [...room.bannedTokens, target.token],
    },
  }
}

export function promoteFacilitatorIfAbsent(room: Room, now: number): Room {
  const facilitator = room.participants[room.facilitatorId]
  if (!facilitator || facilitator.connected || facilitator.disconnectedAt === null) return room
  if (now - facilitator.disconnectedAt < FACILITATOR_ABSENCE_LIMIT_MS) return room

  const successor = Object.values(room.participants)
    .filter((participant) => participant.connected)
    .sort((first, second) => first.joinedAt - second.joinedAt)[0]
  return successor ? { ...room, facilitatorId: successor.id } : room
}

// Keeps the facilitator and anyone who voted: removing a vote would change the round's result.
export function pruneAbsentParticipants(room: Room, now: number): Room {
  const kept = Object.entries(room.participants).filter(([id, participant]) => {
    if (participant.connected || participant.disconnectedAt === null) return true
    if (id === room.facilitatorId || id in room.votes) return true
    return now - participant.disconnectedAt < ABSENT_PARTICIPANT_TTL_MS
  })
  if (kept.length === Object.keys(room.participants).length) return room
  return { ...room, participants: Object.fromEntries(kept) }
}

export function isRoomExpired(room: Room, now: number): boolean {
  return room.emptySince !== null && now - room.emptySince >= EMPTY_ROOM_TTL_MS
}

function makeNameUnique(name: string, takenNames: string[]): string {
  const taken = new Set(takenNames.map((takenName) => takenName.toLowerCase()))
  if (!taken.has(name.toLowerCase())) return name

  for (let suffix = 2; ; suffix++) {
    const tail = ` ${suffix}`
    const candidate = name.slice(0, MAX_NAME_LENGTH - tail.length).trimEnd() + tail
    if (!taken.has(candidate.toLowerCase())) return candidate
  }
}
