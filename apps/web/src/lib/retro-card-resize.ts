import {
  type CanvasPoint,
  type CanvasSize,
  clampCardSize,
  MIN_CANVAS_CARD_SIZE,
} from '@sprintkit/shared'
import { CANVAS_KEYBOARD_STEP, CANVAS_KEYBOARD_STEP_LARGE } from './retro-canvas-geometry.ts'

const KEY_GROWTH: Record<string, CanvasPoint> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}

type NoteBox = CanvasPoint & CanvasSize

/** The note may not cross the right edge of the canvas, so the room around it caps its width. */
function clampToCanvasEdge(size: CanvasSize, origin: CanvasPoint, laneCount: number): CanvasSize {
  const room = Math.max(laneCount - origin.x, MIN_CANVAS_CARD_SIZE)
  return { width: Math.min(size.width, room), height: size.height }
}

export function resizeFromHandle(
  start: NoteBox,
  movedPixels: { dx: number; dy: number },
  unit: number,
  laneCount: number,
): CanvasSize {
  if (!(unit > 0)) return { width: start.width, height: start.height }
  const wanted = clampCardSize({
    width: start.width + movedPixels.dx / unit,
    height: start.height + movedPixels.dy / unit,
  })
  return clampToCanvasEdge(wanted, start, laneCount)
}

/** The keyboard uses the same clamp as the pointer, so both end up in the same sizes. */
export function resizeByKey(
  start: NoteBox,
  key: string,
  large: boolean,
  laneCount: number,
): CanvasSize | null {
  const growth = KEY_GROWTH[key]
  if (!growth) return null
  const step = large ? CANVAS_KEYBOARD_STEP_LARGE : CANVAS_KEYBOARD_STEP
  const wanted = clampCardSize({
    width: start.width + growth.x * step,
    height: start.height + growth.y * step,
  })
  return clampToCanvasEdge(wanted, start, laneCount)
}
