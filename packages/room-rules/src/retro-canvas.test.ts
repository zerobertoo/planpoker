import {
  CANVAS_CARD_HEIGHT,
  CANVAS_CARD_WIDTH,
  clampToCanvas,
  MAX_CANVAS_HEIGHT,
} from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import { relayoutAfterColumnChange, spawnSlot } from './retro-canvas.ts'

const at = (x: number, y: number) => ({ x, y })

describe('clampToCanvas', () => {
  it('keeps a card entirely inside the lanes', () => {
    expect(clampToCanvas(at(-1, -1), 3)).toEqual(at(0, 0))
    expect(clampToCanvas(at(9, 9), 3)).toEqual(
      at(3 - CANVAS_CARD_WIDTH, MAX_CANVAS_HEIGHT - CANVAS_CARD_HEIGHT),
    )
  })

  it('leaves a point that is already inside alone', () => {
    expect(clampToCanvas(at(1.2, 2), 3)).toEqual(at(1.2, 2))
  })
})

describe('spawnSlot', () => {
  it('starts at the top left of the lane, below its title', () => {
    const slot = spawnSlot([], 1)
    expect(slot.x).toBeGreaterThanOrEqual(1)
    expect(slot.x).toBeLessThan(1.1)
    expect(slot.y).toBeGreaterThanOrEqual(0.1)
    expect(slot.y).toBeLessThan(0.3)
  })

  it('fills a row of the lane before starting the next one', () => {
    const first = spawnSlot([], 0)
    const second = spawnSlot([first], 0)
    expect(second.y).toBe(first.y)
    expect(second.x).toBeGreaterThanOrEqual(first.x + CANVAS_CARD_WIDTH)
    const row = [first, second, spawnSlot([first, second], 0)]
    const fourth = spawnSlot([...row, spawnSlot(row, 0)], 0)
    expect(fourth.y).toBeGreaterThanOrEqual(first.y + CANVAS_CARD_HEIGHT)
  })

  it('reuses a hole left by a card that was moved away', () => {
    const first = spawnSlot([], 0)
    const second = spawnSlot([first], 0)
    expect(spawnSlot([second], 0)).toEqual(first)
  })

  it('does not depend on anything but the lane and the cards already placed', () => {
    const placed = [at(0.1, 0), at(0.1, 0.5)]
    expect(spawnSlot(placed, 0)).toEqual(spawnSlot([...placed], 0))
  })

  it('stays inside the canvas when the lane is full', () => {
    const full = Array.from({ length: 40 }, (_, index) => at(0.1, index * 0.2))
    const slot = spawnSlot(full, 0)
    expect(slot.y).toBeLessThanOrEqual(MAX_CANVAS_HEIGHT - CANVAS_CARD_HEIGHT)
  })
})

describe('relayoutAfterColumnChange', () => {
  const centreOf = (lane: number) => lane + (1 - CANVAS_CARD_WIDTH) / 2

  it('carries cards along when two columns swap places', () => {
    const cards = [at(centreOf(0), 1), at(centreOf(1), 2)]
    const moved = relayoutAfterColumnChange(cards, ['a', 'b'], ['b', 'a'])
    expect(moved[0]?.x).toBeCloseTo(centreOf(1))
    expect(moved[1]?.x).toBeCloseTo(centreOf(0))
    expect(moved.map((card) => card.y)).toEqual([1, 2])
  })

  it('keeps the offset of a card dragged into another lane', () => {
    const dragged = at(centreOf(1) - 0.08, 1)
    const [moved] = relayoutAfterColumnChange([dragged], ['a', 'b', 'c'], ['c', 'a', 'b'])
    expect(moved?.x).toBeCloseTo(centreOf(2) - 0.08)
  })

  it('shifts the lanes on the right of a removed column to the left', () => {
    const cards = [at(centreOf(2), 1)]
    const [moved] = relayoutAfterColumnChange(cards, ['a', 'b', 'c'], ['a', 'c'])
    expect(moved?.x).toBeCloseTo(centreOf(1))
  })

  it('does not move anything when a column is added at the end', () => {
    const cards = [at(centreOf(0), 1), at(centreOf(1), 2)]
    expect(relayoutAfterColumnChange(cards, ['a', 'b'], ['a', 'b', 'c'])).toEqual(cards)
  })

  it('clamps a card whose lane vanished instead of leaving it outside', () => {
    const cards = [at(centreOf(2), 1)]
    const [moved] = relayoutAfterColumnChange(cards, ['a', 'b', 'c'], ['a', 'b'])
    expect(moved?.x).toBeLessThanOrEqual(2 - CANVAS_CARD_WIDTH)
  })
})
