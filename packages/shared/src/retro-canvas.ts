export const CANVAS_CARD_WIDTH = 0.8
export const CANVAS_CARD_HEIGHT = 0.7
export const MAX_CANVAS_HEIGHT = 8

export interface CanvasPoint {
  x: number
  y: number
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
