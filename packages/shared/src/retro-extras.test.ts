import { describe, expect, it } from 'vitest'
import { isValidRetroThrowPath, RETRO_STICKER_KINDS, RETRO_THROW_KINDS } from './retro-extras.ts'
import { retroThrowPayloadSchema, setRetroStickerPayloadSchema } from './schemas.ts'

describe('isValidRetroThrowPath', () => {
  it('accepts a path across the board', () => {
    expect(isValidRetroThrowPath({ x: 0.1, y: 0.1 }, { x: 0.8, y: 0.7 })).toBe(true)
  })

  it('rejects identical points', () => {
    expect(isValidRetroThrowPath({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 })).toBe(false)
  })

  it('rejects a path shorter than the minimum distance', () => {
    expect(isValidRetroThrowPath({ x: 0.5, y: 0.5 }, { x: 0.55, y: 0.5 })).toBe(false)
  })

  it.each([
    ['x above 1', { x: 1.01, y: 0.5 }],
    ['y below 0', { x: 0.5, y: -0.01 }],
    ['NaN', { x: Number.NaN, y: 0.5 }],
    ['Infinity', { x: 0.5, y: Number.POSITIVE_INFINITY }],
  ])('rejects %s', (_label, point) => {
    expect(isValidRetroThrowPath({ x: 0.1, y: 0.1 }, point)).toBe(false)
    expect(isValidRetroThrowPath(point, { x: 0.1, y: 0.1 })).toBe(false)
  })
})

describe('retroThrowPayloadSchema', () => {
  const path = { from: { x: 0.1, y: 0.1 }, to: { x: 0.9, y: 0.8 } }

  it('defaults named to false', () => {
    const parsed = retroThrowPayloadSchema.parse({ kind: 'tomato', ...path })
    expect(parsed.named).toBe(false)
  })

  it('rejects an unknown kind', () => {
    expect(retroThrowPayloadSchema.safeParse({ kind: 'anvil', ...path }).success).toBe(false)
  })

  it('strips a target, since a throw never aims at a card or person', () => {
    const parsed = retroThrowPayloadSchema.parse({ kind: 'tomato', ...path, target: 'card-1' })
    expect(parsed).not.toHaveProperty('target')
  })

  it('rejects a path that is out of range or too short', () => {
    expect(
      retroThrowPayloadSchema.safeParse({ kind: 'tomato', from: { x: 2, y: 0 }, to: path.to })
        .success,
    ).toBe(false)
    expect(
      retroThrowPayloadSchema.safeParse({ kind: 'tomato', from: path.from, to: path.from }).success,
    ).toBe(false)
  })
})

describe('setRetroStickerPayloadSchema', () => {
  it('accepts every catalog kind', () => {
    for (const kind of RETRO_STICKER_KINDS) {
      expect(setRetroStickerPayloadSchema.safeParse({ cardId: 'c1', kind, on: true }).success).toBe(
        true,
      )
    }
  })

  it('rejects an unknown kind and carries no name option', () => {
    expect(
      setRetroStickerPayloadSchema.safeParse({ cardId: 'c1', kind: 'poop', on: true }).success,
    ).toBe(false)
    const parsed = setRetroStickerPayloadSchema.parse({
      cardId: 'c1',
      kind: 'love',
      on: true,
      named: true,
    })
    expect(parsed).not.toHaveProperty('named')
  })
})

describe('catalogs', () => {
  it('lists the decided stickers and throws', () => {
    expect(RETRO_STICKER_KINDS).toEqual([
      'agree',
      'important',
      'love',
      'funny',
      'celebrate',
      'confused',
      'look',
    ])
    expect(RETRO_THROW_KINDS).toEqual(['paper-plane', 'paper-ball', 'tomato', 'confetti'])
  })
})
