// A card on the canvas is a small square sticky note; a lane holds a grid of them, as on a whiteboard.
export const CANVAS_CARD_WIDTH = 0.22
export const CANVAS_CARD_HEIGHT = 0.22
export const MAX_CANVAS_HEIGHT = 8

export interface CanvasPoint {
  x: number
  y: number
}

export interface CanvasSize {
  width: number
  height: number
}

export const MIN_CANVAS_CARD_SIZE = 0.14
export const MAX_CANVAS_CARD_SIZE = 0.9

/** A note can be resized, but never into a speck or into something wider than a lane. */
export function clampCardSize(size: CanvasSize): CanvasSize {
  const clamp = (value: number) =>
    Math.min(Math.max(value, MIN_CANVAS_CARD_SIZE), MAX_CANVAS_CARD_SIZE)
  return { width: clamp(size.width), height: clamp(size.height) }
}

export const CANVAS_LANE_PADDING = 0.03
export const CANVAS_NOTE_GAP = 0.02
export const CANVAS_NOTES_PER_ROW = 4
export const CANVAS_LANE_HEADER_HEIGHT = 0.2

const GROUP_PADDING = 0.03
const GROUP_HEADER_HEIGHT = 0.12
const GROUP_COLUMNS = 2
const GROUP_ROWS = 3
const GROUP_SLOTS = GROUP_COLUMNS * GROUP_ROWS

// The footprint does not depend on how many cards are inside, so a group never grows over its neighbours.
// It is narrower than a lane, so a group dropped in one column never spills into the next.
export const CANVAS_GROUP_WIDTH =
  GROUP_PADDING * 2 + GROUP_COLUMNS * CANVAS_CARD_WIDTH + (GROUP_COLUMNS - 1) * CANVAS_NOTE_GAP
export const CANVAS_GROUP_HEIGHT =
  GROUP_HEADER_HEIGHT +
  GROUP_PADDING +
  GROUP_ROWS * CANVAS_CARD_HEIGHT +
  (GROUP_ROWS - 1) * CANVAS_NOTE_GAP

/**
 * Where the card at `index` sits inside a group whose top left corner is `origin`: a grid that
 * fills row by row, so every card in the group stays readable.
 */
export function layoutGroup(origin: CanvasPoint, index: number): CanvasPoint {
  const slot = index % GROUP_SLOTS
  return {
    x: origin.x + GROUP_PADDING + (slot % GROUP_COLUMNS) * (CANVAS_CARD_WIDTH + CANVAS_NOTE_GAP),
    y:
      origin.y +
      GROUP_HEADER_HEIGHT +
      Math.floor(slot / GROUP_COLUMNS) * (CANVAS_CARD_HEIGHT + CANVAS_NOTE_GAP),
  }
}

/** A pointer may sit anywhere on the canvas, including its far edges. */
export function clampCursorToCanvas(point: CanvasPoint, laneCount: number): CanvasPoint {
  return {
    x: Math.min(Math.max(point.x, 0), laneCount),
    y: Math.min(Math.max(point.y, 0), MAX_CANVAS_HEIGHT),
  }
}

/** A group stays inside the lane where most of it sits, so it never covers the neighbouring column. */
export function clampGroupToCanvas(point: CanvasPoint, laneCount: number): CanvasPoint {
  const lane = Math.min(Math.max(Math.floor(point.x + CANVAS_GROUP_WIDTH / 2), 0), laneCount - 1)
  return {
    x: Math.min(Math.max(point.x, lane), lane + 1 - CANVAS_GROUP_WIDTH),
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
