import type { TimerView } from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import { timerRanOut } from './use-timer-end-chime.ts'

const timer: TimerView = { durationMs: 60_000, endsAt: 1_060_000, serverNow: 1_000_000 }

describe('timerRanOut', () => {
  it('is true when the timer vanishes at its end', () => {
    expect(timerRanOut(timer, 500, 500 + 60_000)).toBe(true)
    expect(timerRanOut(timer, 500, 500 + 59_000)).toBe(true)
  })

  it('is false when it was stopped with time still on the clock', () => {
    expect(timerRanOut(timer, 500, 500 + 20_000)).toBe(false)
  })

  it('follows the server clock, not the device clock', () => {
    expect(timerRanOut(timer, 9_000_000, 9_000_000 + 60_000)).toBe(true)
    expect(timerRanOut(timer, 9_000_000, 9_000_000 + 20_000)).toBe(false)
  })
})
