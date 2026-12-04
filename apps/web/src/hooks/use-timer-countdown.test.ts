import { describe, expect, it } from 'vitest'
import { remainingMsOf } from './use-timer-countdown.ts'

const timer = { durationMs: 60_000, endsAt: 160_000, serverNow: 100_000 }

describe('remainingMsOf', () => {
  it('counts down from the full duration when the clocks agree', () => {
    expect(remainingMsOf(timer, 5_000, 5_000)).toBe(60_000)
    expect(remainingMsOf(timer, 35_000, 5_000)).toBe(30_000)
  })

  it('ignores a device clock that runs ahead of the server', () => {
    expect(remainingMsOf(timer, 1_000_000, 1_000_000)).toBe(60_000)
    expect(remainingMsOf(timer, 1_020_000, 1_000_000)).toBe(40_000)
  })

  it('ignores a device clock that runs behind the server', () => {
    expect(remainingMsOf(timer, -500_000, -500_000)).toBe(60_000)
    expect(remainingMsOf(timer, -470_000, -500_000)).toBe(30_000)
  })

  it('never goes below zero', () => {
    expect(remainingMsOf(timer, 500_000, 5_000)).toBe(0)
  })
})
