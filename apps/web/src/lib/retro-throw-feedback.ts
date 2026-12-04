import type { ErrorCode, RetroThrownEvent } from '@sprintkit/shared'
import type { ThrowPlayback } from './retro-motion-preference.ts'

export type ThrowFailureNotice = 'tooFast' | 'failed'

// FORBIDDEN has no notice of its own: the tray already shows that throws are switched off, and it goes away when they are back on.
export function throwFailureNotice(failure: ErrorCode | 'NETWORK'): ThrowFailureNotice | null {
  if (failure === 'RATE_LIMITED') return 'tooFast'
  if (failure === 'FORBIDDEN') return null
  return 'failed'
}

// Silencing drops the animations in flight for good; keeping them would replay old throws when the person unmutes.
export function idsToReleaseWhenSilenced(
  playing: readonly RetroThrownEvent[],
  playback: ThrowPlayback,
): string[] {
  return playback === 'none' ? playing.map(({ id }) => id) : []
}
