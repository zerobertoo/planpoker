import { MAX_CANVAS_CARD_SIZE, MIN_CANVAS_CARD_SIZE } from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import { resizeByKey, resizeFromHandle } from './retro-card-resize.ts'

const UNIT = 500
const LANES = 3
const box = { x: 1, y: 1, width: 0.22, height: 0.22 }

describe('resizeFromHandle', () => {
  it('grows the note by the distance the pointer moved, in lane units', () => {
    const next = resizeFromHandle(box, { dx: 50, dy: 100 }, UNIT, LANES)
    expect(next.width).toBeCloseTo(0.32)
    expect(next.height).toBeCloseTo(0.42)
  })

  it('shrinks the note when the pointer moves back', () => {
    const next = resizeFromHandle(box, { dx: -25, dy: -25 }, UNIT, LANES)
    expect(next.width).toBeCloseTo(0.17)
    expect(next.height).toBeCloseTo(0.17)
  })

  it('never goes below the minimum or above the maximum', () => {
    const tiny = resizeFromHandle(box, { dx: -9999, dy: -9999 }, UNIT, LANES)
    expect(tiny).toEqual({ width: MIN_CANVAS_CARD_SIZE, height: MIN_CANVAS_CARD_SIZE })
    const huge = resizeFromHandle({ ...box, x: 0 }, { dx: 9999, dy: 9999 }, UNIT, LANES)
    expect(huge).toEqual({ width: MAX_CANVAS_CARD_SIZE, height: MAX_CANVAS_CARD_SIZE })
  })

  it('stops at the right edge of the canvas', () => {
    const next = resizeFromHandle({ ...box, x: 2.7 }, { dx: 9999, dy: 0 }, UNIT, LANES)
    expect(next.width).toBeCloseTo(0.3)
  })

  it('does nothing while the scale is not known yet', () => {
    expect(resizeFromHandle(box, { dx: 50, dy: 50 }, 0, LANES)).toEqual({
      width: box.width,
      height: box.height,
    })
  })
})

describe('resizeByKey', () => {
  it('grows and shrinks with the arrow keys, with a bigger step on shift', () => {
    expect(resizeByKey(box, 'ArrowRight', false, LANES)?.width).toBeCloseTo(0.27)
    expect(resizeByKey(box, 'ArrowDown', true, LANES)?.height).toBeCloseTo(0.47)
    expect(resizeByKey(box, 'ArrowLeft', false, LANES)?.width).toBeCloseTo(0.17)
    expect(resizeByKey(box, 'ArrowUp', false, LANES)?.height).toBeCloseTo(0.17)
  })

  it('ignores keys that are not arrows', () => {
    expect(resizeByKey(box, 'a', false, LANES)).toBeNull()
  })
})
