export const MIN_SCALE = 0.25
export const MAX_SCALE = 2

const PAN_MARGIN = 64
const FIT_PADDING = 32
const WHEEL_SENSITIVITY = 0.002
export const ZOOM_BUTTON_STEP = 1.25

/** `x` and `y` are where the world origin sits on screen, in pixels. */
export interface Camera {
  x: number
  y: number
  scale: number
}

export interface Size {
  width: number
  height: number
}

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

interface Point {
  x: number
  y: number
}

export function clampScale(scale: number): number {
  return Math.min(Math.max(scale, MIN_SCALE), MAX_SCALE)
}

/** The world point under the pointer stays under the pointer, which is what makes zoom feel anchored. */
export function zoomAt(camera: Camera, screenPoint: Point, nextScale: number): Camera {
  const scale = clampScale(nextScale)
  const ratio = scale / camera.scale
  return {
    x: screenPoint.x - (screenPoint.x - camera.x) * ratio,
    y: screenPoint.y - (screenPoint.y - camera.y) * ratio,
    scale,
  }
}

/** Zooms at the pointer, then applies the pan margin so zooming never throws the board off screen. */
export function zoomWithin(
  camera: Camera,
  screenPoint: Point,
  nextScale: number,
  viewport: Size,
  world: Size,
): Camera {
  return panBy(zoomAt(camera, screenPoint, nextScale), 0, 0, viewport, world)
}

/** A margin of the world always stays on screen, so the board can never be lost off the edge. */
export function panBy(camera: Camera, dx: number, dy: number, viewport: Size, world: Size): Camera {
  return {
    scale: camera.scale,
    x: Math.min(
      Math.max(camera.x + dx, PAN_MARGIN - world.width * camera.scale),
      viewport.width - PAN_MARGIN,
    ),
    y: Math.min(
      Math.max(camera.y + dy, PAN_MARGIN - world.height * camera.scale),
      viewport.height - PAN_MARGIN,
    ),
  }
}

/**
 * Frames the content centered, and never zooms in past 100%. With no content it shows the columns
 * across the full width from the top, since the world is far taller than any screen.
 */
export function fitToContent(bounds: Box | null, viewport: Size, world: Size): Camera {
  if (!bounds) {
    const scale = clampScale(Math.min(1, (viewport.width - FIT_PADDING * 2) / world.width))
    return { scale, x: (viewport.width - world.width * scale) / 2, y: FIT_PADDING }
  }
  const target = bounds
  const fitScale = Math.min(
    (viewport.width - FIT_PADDING * 2) / target.width,
    (viewport.height - FIT_PADDING * 2) / target.height,
  )
  const scale = clampScale(Math.min(1, fitScale))
  return {
    scale,
    x: viewport.width / 2 - (target.x + target.width / 2) * scale,
    y: viewport.height / 2 - (target.y + target.height / 2) * scale,
  }
}

export function screenToWorld(camera: Camera, screenPoint: Point): Point {
  return {
    x: (screenPoint.x - camera.x) / camera.scale,
    y: (screenPoint.y - camera.y) / camera.scale,
  }
}

export function wheelZoomFactor(deltaY: number): number {
  return Math.exp(-deltaY * WHEEL_SENSITIVITY)
}
