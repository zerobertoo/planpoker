import { describe, expect, it } from 'vitest'
import {
  type Camera,
  clampScale,
  fitToContent,
  MAX_SCALE,
  MIN_SCALE,
  panBy,
  screenToWorld,
  wheelZoomFactor,
  zoomAt,
  zoomWithin,
} from './retro-canvas-camera.ts'

const viewport = { width: 1000, height: 600 }
const world = { width: 1200, height: 2400 }

describe('clampScale', () => {
  it('keeps the zoom between 25% and 200%', () => {
    expect(clampScale(0.1)).toBe(MIN_SCALE)
    expect(clampScale(5)).toBe(MAX_SCALE)
    expect(clampScale(1.3)).toBe(1.3)
  })
})

describe('screenToWorld', () => {
  it('undoes the camera offset and scale', () => {
    const camera: Camera = { x: 100, y: 50, scale: 2 }
    expect(screenToWorld(camera, { x: 300, y: 250 })).toEqual({ x: 100, y: 100 })
  })
})

describe('zoomAt', () => {
  it('keeps the world point under the pointer where it was', () => {
    const camera: Camera = { x: -40, y: 30, scale: 1 }
    const pointer = { x: 420, y: 310 }
    const before = screenToWorld(camera, pointer)
    const zoomed = zoomAt(camera, pointer, 0.5)
    const after = screenToWorld(zoomed, pointer)
    expect(zoomed.scale).toBe(0.5)
    expect(after.x).toBeCloseTo(before.x, 6)
    expect(after.y).toBeCloseTo(before.y, 6)
  })

  it('never goes past the zoom limits', () => {
    const camera: Camera = { x: 0, y: 0, scale: 1 }
    expect(zoomAt(camera, { x: 10, y: 10 }, 9).scale).toBe(MAX_SCALE)
    expect(zoomAt(camera, { x: 10, y: 10 }, 0.01).scale).toBe(MIN_SCALE)
  })
})

describe('zoomWithin', () => {
  it('keeps part of the world on screen when zooming in far from the board', () => {
    const camera: Camera = { x: 800, y: 500, scale: MIN_SCALE }
    const zoomed = zoomWithin(camera, { x: 990, y: 590 }, MAX_SCALE, viewport, world)
    expect(zoomed.scale).toBe(MAX_SCALE)
    expect(zoomed.x + world.width * MAX_SCALE).toBeGreaterThanOrEqual(64)
    expect(zoomed.y + world.height * MAX_SCALE).toBeGreaterThanOrEqual(64)
  })

  it('still anchors the pointer when the result is already inside the margins', () => {
    const camera: Camera = { x: -40, y: 30, scale: 1 }
    const pointer = { x: 420, y: 310 }
    const before = screenToWorld(camera, pointer)
    const after = screenToWorld(zoomWithin(camera, pointer, 1.5, viewport, world), pointer)
    expect(after.x).toBeCloseTo(before.x, 6)
    expect(after.y).toBeCloseTo(before.y, 6)
  })
})

describe('panBy', () => {
  it('moves the camera by the pointer delta', () => {
    expect(panBy({ x: 0, y: 0, scale: 1 }, -30, 20, viewport, world)).toEqual({
      x: -30,
      y: 20,
      scale: 1,
    })
  })

  it('always leaves part of the world on screen, on every side', () => {
    const far = panBy({ x: 0, y: 0, scale: 1 }, -99999, -99999, viewport, world)
    expect(far.x).toBe(64 - world.width)
    expect(far.y).toBe(64 - world.height)
    const near = panBy({ x: 0, y: 0, scale: 1 }, 99999, 99999, viewport, world)
    expect(near.x).toBe(viewport.width - 64)
    expect(near.y).toBe(viewport.height - 64)
  })
})

describe('fitToContent', () => {
  it('frames the width of the columns from the top when the board is empty, never above 100%', () => {
    const camera = fitToContent(null, viewport, world)
    expect(camera.scale).toBeLessThanOrEqual(1)
    expect(camera.scale).toBeGreaterThan(0.5)
    expect(world.width * camera.scale).toBeLessThanOrEqual(viewport.width + 0.001)
    expect(camera.y).toBeGreaterThanOrEqual(0)
    expect(camera.y).toBeLessThan(viewport.height / 2)
  })

  it('does not zoom in on a small group of cards', () => {
    const camera = fitToContent({ x: 100, y: 100, width: 200, height: 150 }, viewport, world)
    expect(camera.scale).toBe(1)
    const center = screenToWorld(camera, { x: viewport.width / 2, y: viewport.height / 2 })
    expect(center.x).toBeCloseTo(200, 6)
    expect(center.y).toBeCloseTo(175, 6)
  })

  it('zooms out until a wide board fits', () => {
    const bounds = { x: 0, y: 0, width: 2000, height: 1200 }
    const camera = fitToContent(bounds, viewport, world)
    expect(camera.scale).toBeLessThan(1)
    expect(bounds.width * camera.scale).toBeLessThanOrEqual(viewport.width)
    expect(bounds.height * camera.scale).toBeLessThanOrEqual(viewport.height)
  })

  it('never goes below the minimum zoom', () => {
    const camera = fitToContent({ x: 0, y: 0, width: 90000, height: 90000 }, viewport, world)
    expect(camera.scale).toBe(MIN_SCALE)
  })
})

describe('wheelZoomFactor', () => {
  it('zooms in when scrolling up, out when scrolling down, and not at all when still', () => {
    expect(wheelZoomFactor(-100)).toBeGreaterThan(1)
    expect(wheelZoomFactor(100)).toBeLessThan(1)
    expect(wheelZoomFactor(0)).toBe(1)
  })
})
