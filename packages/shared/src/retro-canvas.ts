export const CANVAS_CARD_WIDTH = 0.8
export const CANVAS_CARD_HEIGHT = 0.4
export const MAX_CANVAS_HEIGHT = 8

export interface CanvasPoint {
  x: number
  y: number
}

const GROUP_PADDING = 0.04
const GROUP_HEADER_HEIGHT = 0.14
const GROUP_FAN_STEP = 0.04
const GROUP_FAN_SLOTS = 2

// The footprint does not depend on how many cards are inside, so a group never grows over its neighbours.
// It is no wider than a lane, so a group dropped in one column never spills into the next.
export const CANVAS_GROUP_WIDTH =
  CANVAS_CARD_WIDTH + GROUP_PADDING * 2 + GROUP_FAN_STEP * GROUP_FAN_SLOTS
export const CANVAS_GROUP_HEIGHT =
  GROUP_HEADER_HEIGHT + CANVAS_CARD_HEIGHT + GROUP_PADDING + GROUP_FAN_STEP * GROUP_FAN_SLOTS

/** Where the card at `index` sits inside a group whose top left corner is `origin`: a fan, later cards on top. */
export function layoutGroup(origin: CanvasPoint, index: number): CanvasPoint {
  const slot = index % (GROUP_FAN_SLOTS + 1)
  return {
    x: origin.x + GROUP_PADDING + slot * GROUP_FAN_STEP,
    y: origin.y + GROUP_HEADER_HEIGHT + slot * GROUP_FAN_STEP,
  }
}

/** A pointer may sit anywhere on the canvas, including its far edges. */
export function clampCursorToCanvas(point: CanvasPoint, laneCount: number): CanvasPoint {
  return {
    x: Math.min(Math.max(point.x, 0), laneCount),
    y: Math.min(Math.max(point.y, 0), MAX_CANVAS_HEIGHT),
  }
}

export function clampGroupToCanvas(point: CanvasPoint, laneCount: number): CanvasPoint {
  return {
    x: Math.min(Math.max(point.x, 0), laneCount - CANVAS_GROUP_WIDTH),
    y: Math.min(Math.max(point.y, 0), MAX_CANVAS_HEIGHT - CANVAS_GROUP_HEIGHT),
  }
}

/**
 * Positions are in lane units: a lane is 1.0 wide and the canvas is as wide as there are columns,
 * so a position means the same thing on every screen and survives a column being added.
 */
export function clampToCanvas(point: CanvasPoint, laneCount: number): CanvasPoint {
  return {
    x: Math.min(Math.max(point.x, 0), laneCount - CANVAS_CARD_WIDTH),
    y: Math.min(Math.max(point.y, 0), MAX_CANVAS_HEIGHT - CANVAS_CARD_HEIGHT),
  }
}
