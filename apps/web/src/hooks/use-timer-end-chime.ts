import type { TimerView } from '@sprintkit/shared'
import { useEffect, useRef } from 'react'
import { loadTimerMuted, playTimerChime } from '../lib/timer-sound.ts'
import { remainingMsOf } from './use-timer-countdown.ts'

// The server clears a timer the moment it runs out, so the end is seen as the timer vanishing.
// A timer stopped early also vanishes, which is told apart by how much time was left.
const ENDED_WITHIN_MS = 1500

export function timerRanOut(
  previous: TimerView,
  localAtArrival: number,
  localNow: number,
): boolean {
  return remainingMsOf(previous, localNow, localAtArrival) <= ENDED_WITHIN_MS
}

export function useTimerEndChime(timer: TimerView | null): void {
  const last = useRef<{ timer: TimerView; arrivedAt: number } | null>(null)

  useEffect(() => {
    const previous = last.current
    if (timer) {
      last.current = { timer, arrivedAt: Date.now() }
      return
    }
    last.current = null
    if (!previous || loadTimerMuted(window.localStorage)) return
    if (timerRanOut(previous.timer, previous.arrivedAt, Date.now())) playTimerChime()
  }, [timer])
}
