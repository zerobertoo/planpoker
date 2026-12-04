import { describe, expect, it } from 'vitest'
import { findDropTarget } from './retro-canvas-drop-target.ts'

const cards = [
  { id: 'dragged', x: 0, y: 0, groupId: null },
  { id: 'loose', x: 2, y: 1, groupId: null },
  { id: 'inside', x: 4.1, y: 1.35, groupId: 'g1' },
]
const groups = [{ id: 'g1', x: 4, y: 1 }]

describe('findDropTarget', () => {
  it('returns the loose card under the point', () => {
    expect(findDropTarget({ x: 2.4, y: 1.3 }, 'dragged', cards, groups)).toEqual({
      kind: 'card',
      cardId: 'loose',
    })
  })

  it('prefers the group when the point is over it, even over a card inside it', () => {
    expect(findDropTarget({ x: 4.3, y: 1.6 }, 'dragged', cards, groups)).toEqual({
      kind: 'group',
      groupId: 'g1',
    })
  })

  it('returns null over empty felt', () => {
    expect(findDropTarget({ x: 1, y: 5 }, 'dragged', cards, groups)).toBeNull()
  })

  it('never targets the dragged card itself', () => {
    expect(findDropTarget({ x: 0.3, y: 0.3 }, 'dragged', cards, groups)).toBeNull()
  })
})
