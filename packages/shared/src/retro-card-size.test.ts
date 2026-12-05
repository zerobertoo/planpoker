import { describe, expect, it } from 'vitest'
import {
  CANVAS_CARD_HEIGHT,
  CANVAS_CARD_WIDTH,
  clampCardSize,
  MAX_CANVAS_CARD_SIZE,
  MIN_CANVAS_CARD_SIZE,
} from './retro-canvas.ts'

describe('clampCardSize', () => {
  it('keeps a size that is already allowed', () => {
    expect(clampCardSize({ width: 0.3, height: 0.4 })).toEqual({ width: 0.3, height: 0.4 })
  })

  it('never lets a note shrink below the minimum', () => {
    expect(clampCardSize({ width: 0, height: -2 })).toEqual({
      width: MIN_CANVAS_CARD_SIZE,
      height: MIN_CANVAS_CARD_SIZE,
    })
  })

  it('never lets a note grow past the maximum, so it fits inside one lane', () => {
    expect(clampCardSize({ width: 50, height: 50 })).toEqual({
      width: MAX_CANVAS_CARD_SIZE,
      height: MAX_CANVAS_CARD_SIZE,
    })
    expect(MAX_CANVAS_CARD_SIZE).toBeLessThan(1)
  })

  it('has a default note size inside the allowed range', () => {
    for (const side of [CANVAS_CARD_WIDTH, CANVAS_CARD_HEIGHT]) {
      expect(side).toBeGreaterThanOrEqual(MIN_CANVAS_CARD_SIZE)
      expect(side).toBeLessThanOrEqual(MAX_CANVAS_CARD_SIZE)
    }
  })
})
