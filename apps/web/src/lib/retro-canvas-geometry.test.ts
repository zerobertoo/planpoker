import { CANVAS_CARD_HEIGHT, CANVAS_CARD_WIDTH, MAX_CANVAS_HEIGHT } from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import {
  CANVAS_KEYBOARD_STEP,
  CANVAS_KEYBOARD_STEP_LARGE,
  dragPosition,
  moveByKey,
  visibleCanvasHeight,
  worldSize,
} from './retro-canvas-geometry.ts'

describe('worldSize', () => {
  it('fits the lanes to the width, so a lane is the same share of the screen at any width', () => {
    const narrow = worldSize(2, 1200)
    const wide = worldSize(2, 2000)
    expect(narrow.unit).toBeCloseTo(600)
    expect(wide.unit).toBeCloseTo(1000)
    expect(wide.height).toBeCloseTo(MAX_CANVAS_HEIGHT * 1000)
  })

  it('never goes below a readable lane, so a crowded board scrolls instead of squeezing', () => {
    expect(worldSize(8, 800).unit).toBeGreaterThanOrEqual(480)
  })
})

describe('dragPosition', () => {
  it('turns a pointer move into lane units at the current scale', () => {
    const next = dragPosition({ x: 1, y: 1 }, { dx: 200, dy: 100 }, 200, 3)
    expect(next.x).toBeCloseTo(2)
    expect(next.y).toBeCloseTo(1.5)
  })

  it('stops at the edges instead of leaving the canvas', () => {
    const next = dragPosition({ x: 1, y: 1 }, { dx: 99_999, dy: -99_999 }, 200, 3)
    expect(next.x).toBeCloseTo(3 - CANVAS_CARD_WIDTH)
    expect(next.y).toBe(0)
  })

  it('ignores a pointer move when the scale is not usable yet', () => {
    expect(dragPosition({ x: 1, y: 1 }, { dx: 50, dy: 50 }, 0, 3)).toEqual({ x: 1, y: 1 })
  })
})

describe('moveByKey', () => {
  it('moves one small step with an arrow, a large one with shift', () => {
    expect(moveByKey({ x: 1, y: 1 }, 'ArrowRight', false, 3)).toEqual({
      x: 1 + CANVAS_KEYBOARD_STEP,
      y: 1,
    })
    expect(moveByKey({ x: 1, y: 1 }, 'ArrowUp', true, 3)).toEqual({
      x: 1,
      y: 1 - CANVAS_KEYBOARD_STEP_LARGE,
    })
  })

  it('stays inside the canvas', () => {
    expect(moveByKey({ x: 0, y: 0 }, 'ArrowLeft', false, 3)).toEqual({ x: 0, y: 0 })
    const corner = moveByKey(
      { x: 3 - CANVAS_CARD_WIDTH, y: MAX_CANVAS_HEIGHT - CANVAS_CARD_HEIGHT },
      'ArrowDown',
      true,
      3,
    )
    expect(corner?.y).toBeCloseTo(MAX_CANVAS_HEIGHT - CANVAS_CARD_HEIGHT)
  })

  it('returns null for keys that do not move a card', () => {
    expect(moveByKey({ x: 1, y: 1 }, 'a', false, 3)).toBeNull()
  })
})

describe('visibleCanvasHeight', () => {
  it('shows a few lanes of room even for an empty board', () => {
    expect(visibleCanvasHeight([])).toBeGreaterThanOrEqual(2.5)
  })

  it('grows with the lowest card, leaving room to drag further down', () => {
    const low = visibleCanvasHeight([{ x: 0, y: 3 }])
    expect(low).toBeGreaterThan(3 + CANVAS_CARD_HEIGHT)
  })

  it('never goes past the canvas', () => {
    expect(visibleCanvasHeight([{ x: 0, y: MAX_CANVAS_HEIGHT }])).toBe(MAX_CANVAS_HEIGHT)
  })
})
