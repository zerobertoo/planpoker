import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDebouncer } from './debounce.ts'

describe('createDebouncer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs only the last call, after the pause', () => {
    const calls: string[] = []
    const debouncer = createDebouncer((value: string) => calls.push(value), 250)

    debouncer.run('h')
    vi.advanceTimersByTime(100)
    debouncer.run('he')
    vi.advanceTimersByTime(100)
    debouncer.run('hello')
    expect(calls).toEqual([])

    vi.advanceTimersByTime(250)
    expect(calls).toEqual(['hello'])
  })

  it('drops a pending call when cancelled, so nothing runs after a card is sent', () => {
    const calls: string[] = []
    const debouncer = createDebouncer((value: string) => calls.push(value), 250)

    debouncer.run('typing')
    debouncer.cancel()
    vi.advanceTimersByTime(1000)
    expect(calls).toEqual([])
  })

  it('can run again after it fired or was cancelled', () => {
    const calls: string[] = []
    const debouncer = createDebouncer((value: string) => calls.push(value), 250)

    debouncer.run('one')
    vi.advanceTimersByTime(250)
    debouncer.run('two')
    debouncer.cancel()
    debouncer.run('three')
    vi.advanceTimersByTime(250)
    expect(calls).toEqual(['one', 'three'])
  })
})
