import { describe, expect, it } from 'vitest'
import { MAX_NAME_LENGTH } from './limits.ts'
import { castVotePayloadSchema, createRoomPayloadSchema, joinRoomPayloadSchema } from './schemas.ts'

describe('createRoomPayloadSchema', () => {
  it('trims the name and accepts a known deck', () => {
    const parsed = createRoomPayloadSchema.parse({ name: '  Ana  ', deck: 'fibonacci' })
    expect(parsed).toEqual({ name: 'Ana', deck: 'fibonacci' })
  })

  it('rejects empty, blank and over-long names', () => {
    expect(createRoomPayloadSchema.safeParse({ name: '', deck: 'tshirt' }).success).toBe(false)
    expect(createRoomPayloadSchema.safeParse({ name: '   ', deck: 'tshirt' }).success).toBe(false)
    const tooLong = 'a'.repeat(MAX_NAME_LENGTH + 1)
    expect(createRoomPayloadSchema.safeParse({ name: tooLong, deck: 'tshirt' }).success).toBe(false)
    const atLimit = 'a'.repeat(MAX_NAME_LENGTH)
    expect(createRoomPayloadSchema.safeParse({ name: atLimit, deck: 'tshirt' }).success).toBe(true)
  })

  it('rejects an unknown deck', () => {
    expect(createRoomPayloadSchema.safeParse({ name: 'Ana', deck: 'custom' }).success).toBe(false)
  })
})

describe('joinRoomPayloadSchema', () => {
  it('makes the token optional', () => {
    expect(joinRoomPayloadSchema.safeParse({ roomId: 'abc', name: 'Bia' }).success).toBe(true)
    expect(
      joinRoomPayloadSchema.safeParse({ roomId: 'abc', name: 'Bia', token: 't' }).success,
    ).toBe(true)
  })

  it('requires a room id', () => {
    expect(joinRoomPayloadSchema.safeParse({ name: 'Bia' }).success).toBe(false)
  })
})

describe('castVotePayloadSchema', () => {
  it('accepts a card or null to remove the vote', () => {
    expect(castVotePayloadSchema.safeParse({ card: '5' }).success).toBe(true)
    expect(castVotePayloadSchema.safeParse({ card: null }).success).toBe(true)
  })

  it('rejects a missing or non-string card', () => {
    expect(castVotePayloadSchema.safeParse({}).success).toBe(false)
    expect(castVotePayloadSchema.safeParse({ card: 5 }).success).toBe(false)
  })
})
