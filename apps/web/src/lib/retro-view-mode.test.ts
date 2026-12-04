import { describe, expect, it } from 'vitest'
import {
  CANVAS_MIN_VIEWPORT_WIDTH,
  loadRetroViewMode,
  resolveRetroViewMode,
  saveRetroViewMode,
} from './retro-view-mode.ts'

function fakeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial }
  return {
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value
    },
  }
}

describe('resolveRetroViewMode', () => {
  it('opens the canvas on a desktop and the list on a phone when nothing was chosen', () => {
    expect(resolveRetroViewMode(null, CANVAS_MIN_VIEWPORT_WIDTH)).toBe('canvas')
    expect(resolveRetroViewMode(null, CANVAS_MIN_VIEWPORT_WIDTH - 1)).toBe('list')
  })

  it('keeps what the person chose, whatever the screen', () => {
    expect(resolveRetroViewMode('list', 1600)).toBe('list')
    expect(resolveRetroViewMode('canvas', 390)).toBe('canvas')
  })
})

describe('the remembered choice', () => {
  it('round-trips', () => {
    const storage = fakeStorage()
    saveRetroViewMode(storage, 'list')
    expect(loadRetroViewMode(storage)).toBe('list')
  })

  it('is nothing at all when empty or garbage', () => {
    expect(loadRetroViewMode(fakeStorage())).toBeNull()
    expect(loadRetroViewMode(fakeStorage({ 'sprintkit:retro-view': 'cinema' }))).toBeNull()
  })

  it('survives a storage that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(loadRetroViewMode(broken)).toBeNull()
    expect(() => saveRetroViewMode(broken, 'canvas')).not.toThrow()
  })
})
