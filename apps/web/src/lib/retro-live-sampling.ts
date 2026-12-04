import type { CanvasPoint } from '@sprintkit/shared'

export const LIVE_MIN_INTERVAL_MS = 50
export const LIVE_MIN_MOVEMENT = 0.003

const SNAP_DISTANCE = 0.001
const EASE_TIME_CONSTANT_MS = 70

export interface SentPoint extends CanvasPoint {
  sentAt: number
}

/** At most 20 points per second, and only when the pointer actually moved. */
export function shouldSendLivePoint(
  last: SentPoint | null,
  point: CanvasPoint,
  now: number,
): boolean {
  if (!last) return true
  if (now - last.sentAt < LIVE_MIN_INTERVAL_MS) return false
  return Math.hypot(point.x - last.x, point.y - last.y) >= LIVE_MIN_MOVEMENT
}

/** Frames arrive at 10 Hz; easing toward the latest one makes remote pointers glide instead of jump. */
export function easeToward(
  from: CanvasPoint,
  to: CanvasPoint,
  elapsedMs: number,
  reducedMotion = false,
): CanvasPoint {
  if (reducedMotion) return { x: to.x, y: to.y }
  if (Math.hypot(to.x - from.x, to.y - from.y) < SNAP_DISTANCE) return { x: to.x, y: to.y }
  const share = 1 - Math.exp(-elapsedMs / EASE_TIME_CONSTANT_MS)
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }
}
