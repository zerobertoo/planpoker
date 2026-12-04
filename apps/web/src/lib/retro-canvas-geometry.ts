import {
  CANVAS_CARD_HEIGHT,
  type CanvasPoint,
  clampToCanvas,
  MAX_CANVAS_HEIGHT,
} from '@sprintkit/shared'

export const CANVAS_KEYBOARD_STEP = 0.05
export const CANVAS_KEYBOARD_STEP_LARGE = 0.25

const MIN_LANE_PIXELS = 480
const MIN_VISIBLE_HEIGHT = 3
const ROOM_BELOW_LOWEST_CARD = 1.5

const KEY_DIRECTIONS: Record<string, CanvasPoint> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}

/**
 * The canvas is as wide as its lanes and is scaled to fit the available width, but a lane never
 * gets narrower than a card can be read in; a crowded board scrolls sideways instead.
 */
export function worldSize(laneCount: number, availableWidth: number) {
  const unit = Math.max(availableWidth / laneCount, MIN_LANE_PIXELS)
  return { unit, width: unit * laneCount, height: unit * MAX_CANVAS_HEIGHT }
}

export function dragPosition(
  start: CanvasPoint,
  movedPixels: { dx: number; dy: number },
  unit: number,
  laneCount: number,
): CanvasPoint {
  if (!(unit > 0)) return start
  return clampToCanvas(
    { x: start.x + movedPixels.dx / unit, y: start.y + movedPixels.dy / unit },
    laneCount,
  )
}

/** The keyboard path uses the same clamp as the pointer path, so both end up in the same places. */
export function moveByKey(
  from: CanvasPoint,
  key: string,
  large: boolean,
  laneCount: number,
): CanvasPoint | null {
  const direction = KEY_DIRECTIONS[key]
  if (!direction) return null
  const step = large ? CANVAS_KEYBOARD_STEP_LARGE : CANVAS_KEYBOARD_STEP
  return clampToCanvas(
    { x: from.x + direction.x * step, y: from.y + direction.y * step },
    laneCount,
  )
}

/**
 * The canvas is tall enough for the lowest card plus room to drag it further down, so a board with
 * a few cards is not a screen of empty felt. It still never exceeds the canvas itself.
 */
export function visibleCanvasHeight(cards: CanvasPoint[]): number {
  const lowest = cards.reduce((deepest, card) => Math.max(deepest, card.y), 0)
  const wanted = Math.max(MIN_VISIBLE_HEIGHT, lowest + CANVAS_CARD_HEIGHT + ROOM_BELOW_LOWEST_CARD)
  return Math.min(wanted, MAX_CANVAS_HEIGHT)
}
