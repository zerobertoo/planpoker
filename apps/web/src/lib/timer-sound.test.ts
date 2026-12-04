import { describe, expect, it } from 'vitest'
import { loadTimerMuted, saveTimerMuted } from './timer-sound.ts'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

describe('timer sound preference', () => {
  it('starts with the sound on and remembers a mute', () => {
    const storage = memoryStorage()
    expect(loadTimerMuted(storage)).toBe(false)
    saveTimerMuted(storage, true)
    expect(loadTimerMuted(storage)).toBe(true)
    saveTimerMuted(storage, false)
    expect(loadTimerMuted(storage)).toBe(false)
  })

  it('survives blocked storage', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(loadTimerMuted(blocked)).toBe(false)
    expect(() => saveTimerMuted(blocked, true)).not.toThrow()
  })
})
