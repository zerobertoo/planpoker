const STORAGE_KEY = 'sprintkit:retro-throws'

export type ThrowPlayback = 'none' | 'fade' | 'full'

export function decideThrowPlayback(input: {
  muted: boolean
  prefersReducedMotion: boolean
  unmutedUnderReducedMotion: boolean
}): ThrowPlayback {
  if (input.muted) return 'none'
  if (!input.prefersReducedMotion) return 'full'
  return input.unmutedUnderReducedMotion ? 'fade' : 'none'
}

// With no saved choice, throws start muted for people who asked their system for less motion.
export function readThrowMute(
  storage: Pick<Storage, 'getItem'> | null,
  prefersReducedMotion: boolean,
): { muted: boolean; unmutedUnderReducedMotion: boolean } {
  let saved: string | null = null
  try {
    saved = storage?.getItem(STORAGE_KEY) ?? null
  } catch {
    saved = null
  }
  if (saved === 'muted') return { muted: true, unmutedUnderReducedMotion: false }
  if (saved === 'unmuted') {
    return { muted: false, unmutedUnderReducedMotion: prefersReducedMotion }
  }
  return { muted: prefersReducedMotion, unmutedUnderReducedMotion: false }
}

export function writeThrowMute(storage: Pick<Storage, 'setItem'> | null, muted: boolean): void {
  try {
    storage?.setItem(STORAGE_KEY, muted ? 'muted' : 'unmuted')
  } catch {
    // The choice only lasts for this visit when storage is unavailable.
  }
}
