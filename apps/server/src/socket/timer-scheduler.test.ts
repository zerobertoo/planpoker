import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TimerScheduler } from './timer-scheduler.ts'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('TimerScheduler', () => {
  it('calls back once, when the delay has passed', () => {
    const scheduler = new TimerScheduler()
    const onDue = vi.fn()
    scheduler.schedule('room', 1000, onDue)

    vi.advanceTimersByTime(999)
    expect(onDue).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onDue).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(10_000)
    expect(onDue).toHaveBeenCalledTimes(1)
  })

  it('replaces the previous timeout of the same room', () => {
    const scheduler = new TimerScheduler()
    const first = vi.fn()
    const second = vi.fn()
    scheduler.schedule('room', 1000, first)
    scheduler.schedule('room', 2000, second)

    vi.advanceTimersByTime(2000)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('keeps rooms independent', () => {
    const scheduler = new TimerScheduler()
    const a = vi.fn()
    const b = vi.fn()
    scheduler.schedule('a', 1000, a)
    scheduler.schedule('b', 1000, b)
    scheduler.cancel('a')

    vi.advanceTimersByTime(1000)
    expect(a).not.toHaveBeenCalled()
    expect(b).toHaveBeenCalledTimes(1)
  })

  it('cancels everything on shutdown', () => {
    const scheduler = new TimerScheduler()
    const onDue = vi.fn()
    scheduler.schedule('a', 1000, onDue)
    scheduler.schedule('b', 1000, onDue)
    scheduler.cancelAll()

    vi.advanceTimersByTime(5000)
    expect(onDue).not.toHaveBeenCalled()
  })

  it('ignores cancelling a room that has no timeout', () => {
    expect(() => new TimerScheduler().cancel('nobody')).not.toThrow()
  })
})
