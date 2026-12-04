import { z } from 'zod'
import { DECKS } from './decks.ts'
import { MAX_NAME_LENGTH, MAX_TIMER_SECONDS, MIN_TIMER_SECONDS } from './limits.ts'

const MAX_CARD_LENGTH = 8
const MAX_ROOM_ID_LENGTH = 64
const MAX_TOKEN_LENGTH = 128

export const deckSchema = z.enum(DECKS)

export const participantNameSchema = z.string().trim().min(1).max(MAX_NAME_LENGTH)

export const roomIdSchema = z.string().min(1).max(MAX_ROOM_ID_LENGTH)

export const tokenSchema = z.string().min(1).max(MAX_TOKEN_LENGTH)

// Only checked when the server runs with ACCESS_CODE; ignored otherwise.
export const accessCodeSchema = z.string().max(128)

export const createRoomPayloadSchema = z.object({
  name: participantNameSchema,
  deck: deckSchema,
  accessCode: accessCodeSchema.optional(),
})

export const joinRoomPayloadSchema = z.object({
  roomId: roomIdSchema,
  name: participantNameSchema,
  token: tokenSchema.optional(),
})

// Membership in the room's deck is checked by the room rules, which know the deck.
export const castVotePayloadSchema = z.object({
  card: z.string().min(1).max(MAX_CARD_LENGTH).nullable(),
})

export const startTimerPayloadSchema = z.object({
  seconds: z.number().int().min(MIN_TIMER_SECONDS).max(MAX_TIMER_SECONDS),
})

export const transferFacilitatorPayloadSchema = z.object({
  participantId: z.string().min(1).max(64),
})

export type TransferFacilitatorPayload = z.infer<typeof transferFacilitatorPayloadSchema>
export type StartTimerPayload = z.infer<typeof startTimerPayloadSchema>
export type CreateRoomPayload = z.infer<typeof createRoomPayloadSchema>
export type JoinRoomPayload = z.infer<typeof joinRoomPayloadSchema>
export type CastVotePayload = z.infer<typeof castVotePayloadSchema>
