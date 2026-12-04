import { describe, expect, it } from 'vitest'
import {
  easeToward,
  LIVE_MIN_INTERVAL_MS,
  LIVE_MIN_MOVEMENT,
  shouldSendLivePoint,
} from './retro-live-sampling.ts'

describe('shouldSendLivePoint', () => {
  it('always sends the first point', () => {
    expect(shouldSendLivePoint(null, { x: 1, y: 1 }, 0)).toBe(true)
  })

  it('waits for the minimum interval', () => {
    const last = { x: 1, y: 1, sentAt: 1000 }
    expect(shouldSendLivePoint(last, { x: 2, y: 2 }, 1000 + LIVE_MIN_INTERVAL_MS - 1)).toBe(false)
    expect(shouldSendLivePoint(last, { x: 2, y: 2 }, 1000 + LIVE_MIN_INTERVAL_MS)).toBe(true)
  })

  it('ignores movement below the dead band, so a resting pointer sends nothing', () => {
    const last = { x: 1, y: 1, sentAt: 0 }
    const tiny = LIVE_MIN_MOVEMENT / 2
    expect(shouldSendLivePoint(last, { x: 1 + tiny, y: 1 }, 10_000)).toBe(false)
    expect(shouldSendLivePoint(last, { x: 1 + LIVE_MIN_MOVEMENT * 2, y: 1 }, 10_000)).toBe(true)
  })
})

describe('easeToward', () => {
  it('moves part of the way and never overshoots', () => {
    const next = easeToward({ x: 0, y: 0 }, { x: 10, y: 0 }, 16)
    expect(next.x).toBeGreaterThan(0)
    expect(next.x).toBeLessThan(10)
  })

  it('snaps to the target when reduced motion is on', () => {
    expect(easeToward({ x: 0, y: 0 }, { x: 10, y: 4 }, 16, true)).toEqual({ x: 10, y: 4 })
  })

  it('lands exactly on the target once it is close enough', () => {
    expect(easeToward({ x: 9.9999, y: 4 }, { x: 10, y: 4 }, 16)).toEqual({ x: 10, y: 4 })
  })
})
