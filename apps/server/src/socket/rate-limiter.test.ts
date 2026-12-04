import { describe, expect, it } from 'vitest'
import { RateLimiter } from './rate-limiter.ts'

describe('RateLimiter', () => {
  it('allows up to the limit inside a window and refuses the rest', () => {
    let time = 0
    const limiter = new RateLimiter(2, 1000, () => time)
    expect(limiter.allow('a')).toBe(true)
    expect(limiter.allow('a')).toBe(true)
    expect(limiter.allow('a')).toBe(false)
    time = 999
    expect(limiter.allow('a')).toBe(false)
  })

  it('starts a fresh window once the previous one ends', () => {
    let time = 0
    const limiter = new RateLimiter(1, 1000, () => time)
    expect(limiter.allow('a')).toBe(true)
    expect(limiter.allow('a')).toBe(false)
    time = 1000
    expect(limiter.allow('a')).toBe(true)
  })

  it('counts each key on its own', () => {
    const limiter = new RateLimiter(1, 1000, () => 0)
    expect(limiter.allow('a')).toBe(true)
    expect(limiter.allow('b')).toBe(true)
  })

  it('forgets expired keys when swept', () => {
    let time = 0
    const limiter = new RateLimiter(1, 1000, () => time)
    limiter.allow('a')
    time = 2000
    limiter.sweep()
    expect(limiter.allow('a')).toBe(true)
  })
})
