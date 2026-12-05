import type { RetroStickerView } from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import { topReactions } from './retro-reactions.ts'

const stickers: RetroStickerView[] = [
  { kind: 'agree', count: 1, mine: false },
  { kind: 'love', count: 4, mine: true },
  { kind: 'funny', count: 2, mine: false },
  { kind: 'celebrate', count: 2, mine: false },
  { kind: 'look', count: 0, mine: false },
]

describe('topReactions', () => {
  it('lists the most used reactions first', () => {
    expect(topReactions(stickers, 3).shown.map(({ kind }) => kind)).toEqual([
      'love',
      'funny',
      'celebrate',
    ])
  })

  it('breaks ties by the fixed order of the kinds, so the face never reshuffles', () => {
    const tied: RetroStickerView[] = [
      { kind: 'celebrate', count: 2, mine: false },
      { kind: 'funny', count: 2, mine: false },
    ]
    expect(topReactions(tied, 2).shown.map(({ kind }) => kind)).toEqual(['funny', 'celebrate'])
  })

  it('ignores reactions nobody used', () => {
    expect(topReactions(stickers, 10).shown.some(({ kind }) => kind === 'look')).toBe(false)
  })

  it('reports how many reactions did not fit', () => {
    expect(topReactions(stickers, 2).hidden).toBe(2)
    expect(topReactions(stickers, 10).hidden).toBe(0)
  })

  it("keeps the viewer's own reaction visible even when it is not in the top", () => {
    const own: RetroStickerView[] = [
      { kind: 'agree', count: 5, mine: false },
      { kind: 'funny', count: 4, mine: false },
      { kind: 'look', count: 1, mine: true },
    ]
    expect(topReactions(own, 2).shown.map(({ kind }) => kind)).toEqual(['agree', 'look'])
  })

  it('is empty when there are no reactions', () => {
    expect(topReactions([], 3)).toEqual({ shown: [], hidden: 0 })
  })
})
