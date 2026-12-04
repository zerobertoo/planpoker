import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import {
  type Box,
  type Camera,
  clampScale,
  fitToContent,
  panBy,
  type Size,
  wheelZoomFactor,
  zoomAt,
  zoomWithin,
} from '../lib/retro-canvas-camera.ts'

const EASE_MS = 150

interface UseCanvasCameraOptions {
  viewportRef: RefObject<HTMLElement | null>
  worldRef: RefObject<HTMLElement | null>
  world: Size
  contentBounds: () => Box | null
  reducedMotion: boolean
}

const START: Camera = { x: 0, y: 0, scale: 1 }

const INTERACTIVE_SELECTOR =
  'button, input, textarea, select, a, [role="toolbar"], [contenteditable], [data-live-key^="card:"], [data-live-key^="group:"]'

function isInteractive(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest(INTERACTIVE_SELECTOR) !== null
}

function isBackground(target: EventTarget | null, viewport: HTMLElement | null): boolean {
  if (!(target instanceof HTMLElement) || !viewport) return false
  return !isInteractive(target) && viewport.contains(target)
}

/**
 * The camera lives in a ref and goes straight to the world element's transform, so wheel and pan
 * frames never re-render the cards. Only the rounded percentage is React state, at most once a frame.
 */
export function useCanvasCamera({
  viewportRef,
  worldRef,
  world,
  contentBounds,
  reducedMotion,
}: UseCanvasCameraOptions) {
  const cameraRef = useRef<Camera>(START)
  const [percent, setPercent] = useState(100)
  const frame = useRef(0)
  const easing = useRef(0)
  const spaceHeld = useRef(false)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const panning = useRef(false)
  const pendingTarget = useRef<Camera | null>(null)
  const latest = useRef({ world, contentBounds, reducedMotion })
  latest.current = { world, contentBounds, reducedMotion }

  const viewportSize = useCallback((): Size => {
    const element = viewportRef.current
    return { width: element?.clientWidth ?? 1, height: element?.clientHeight ?? 1 }
  }, [viewportRef])

  const apply = useCallback(
    (camera: Camera) => {
      cameraRef.current = camera
      const element = worldRef.current
      if (element) {
        element.style.transform = `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.scale})`
      }
      if (frame.current) return
      frame.current = requestAnimationFrame(() => {
        frame.current = 0
        setPercent(Math.round(cameraRef.current.scale * 100))
      })
    },
    [worldRef],
  )

  const moveTo = useCallback(
    (target: Camera) => {
      cancelAnimationFrame(easing.current)
      if (latest.current.reducedMotion) {
        pendingTarget.current = null
        apply(target)
        return
      }
      pendingTarget.current = target
      const from = cameraRef.current
      const started = performance.now()
      const step = (now: number) => {
        const progress = Math.min((now - started) / EASE_MS, 1)
        const eased = 1 - (1 - progress) ** 3
        apply({
          x: from.x + (target.x - from.x) * eased,
          y: from.y + (target.y - from.y) * eased,
          scale: from.scale + (target.scale - from.scale) * eased,
        })
        if (progress < 1) easing.current = requestAnimationFrame(step)
        else pendingTarget.current = null
      }
      easing.current = requestAnimationFrame(step)
    },
    [apply],
  )

  // Rapid clicks build on where the animation is heading, not on its current frame
  const zoomBy = useCallback(
    (factor: number) => {
      const size = viewportSize()
      const center = { x: size.width / 2, y: size.height / 2 }
      const current = pendingTarget.current ?? cameraRef.current
      moveTo(
        zoomWithin(current, center, clampScale(current.scale * factor), size, latest.current.world),
      )
    },
    [moveTo, viewportSize],
  )

  const reset = useCallback(() => {
    const size = viewportSize()
    const center = { x: size.width / 2, y: size.height / 2 }
    moveTo(zoomWithin(cameraRef.current, center, 1, size, latest.current.world))
  }, [moveTo, viewportSize])

  const panByKeys = useCallback(
    (dx: number, dy: number) => {
      cancelAnimationFrame(easing.current)
      pendingTarget.current = null
      apply(panBy(cameraRef.current, dx, dy, viewportSize(), latest.current.world))
    },
    [apply, viewportSize],
  )

  const fit = useCallback(() => {
    moveTo(fitToContent(latest.current.contentBounds(), viewportSize(), latest.current.world))
  }, [moveTo, viewportSize])

  const panToKeepVisible = useCallback(
    (box: Box) => {
      const size = viewportSize()
      const camera = cameraRef.current
      const margin = 24
      const left = box.x * camera.scale + camera.x
      const top = box.y * camera.scale + camera.y
      const right = left + box.width * camera.scale
      const bottom = top + box.height * camera.scale
      let dx = 0
      let dy = 0
      if (left < margin) dx = margin - left
      else if (right > size.width - margin) dx = size.width - margin - right
      if (top < margin) dy = margin - top
      else if (bottom > size.height - margin) dy = size.height - margin - bottom
      if (dx !== 0 || dy !== 0) {
        apply(panBy(camera, dx, dy, size, latest.current.world))
      }
    },
    [apply, viewportSize],
  )

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    function onWheel(event: WheelEvent) {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const box = viewport?.getBoundingClientRect()
      if (!box) return
      cancelAnimationFrame(easing.current)
      pendingTarget.current = null
      const camera = cameraRef.current
      const pointer = { x: event.clientX - box.left, y: event.clientY - box.top }
      apply(
        zoomWithin(
          camera,
          pointer,
          camera.scale * wheelZoomFactor(event.deltaY),
          viewportSize(),
          latest.current.world,
        ),
      )
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.code === 'Space' && !isInteractive(event.target)) spaceHeld.current = true
    }
    function onKeyUp(event: KeyboardEvent) {
      if (event.code === 'Space') spaceHeld.current = false
    }
    // keyup never arrives when the window loses focus while Space is held
    function releaseSpace() {
      spaceHeld.current = false
    }
    viewport.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', releaseSpace)
    return () => {
      viewport.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', releaseSpace)
      cancelAnimationFrame(frame.current)
      cancelAnimationFrame(easing.current)
    }
  }, [viewportRef, apply, viewportSize])

  const handlers = {
    onPointerDown(event: React.PointerEvent<HTMLElement>) {
      const viewport = viewportRef.current
      const onControl = isInteractive(event.target)
      const wantsPan =
        (event.button === 1 && !onControl) ||
        (event.button === 0 &&
          !onControl &&
          (spaceHeld.current || isBackground(event.target, viewport)))
      if (event.pointerType === 'touch') {
        if (onControl) return
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
        if (pointers.current.size < 2 && !wantsPan) return
      } else if (!wantsPan) {
        return
      }
      event.preventDefault()
      panning.current = true
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
      viewport?.setPointerCapture(event.pointerId)
    },
    onPointerMove(event: React.PointerEvent<HTMLElement>) {
      const previous = pointers.current.get(event.pointerId)
      if (!panning.current || !previous) return
      const viewport = viewportRef.current
      const box = viewport?.getBoundingClientRect()
      if (!box) return
      const size = viewportSize()
      const camera = cameraRef.current
      if (pointers.current.size >= 2) {
        const others = [...pointers.current.entries()].filter(([id]) => id !== event.pointerId)
        const other = others[0]?.[1]
        if (other) {
          const before = Math.hypot(previous.x - other.x, previous.y - other.y)
          const after = Math.hypot(event.clientX - other.x, event.clientY - other.y)
          const middle = {
            x: (event.clientX + other.x) / 2 - box.left,
            y: (event.clientY + other.y) / 2 - box.top,
          }
          const zoomed =
            before > 0 ? zoomAt(camera, middle, camera.scale * (after / before)) : camera
          apply(
            panBy(
              zoomed,
              (event.clientX - previous.x) / 2,
              (event.clientY - previous.y) / 2,
              size,
              latest.current.world,
            ),
          )
        }
      } else {
        apply(
          panBy(
            camera,
            event.clientX - previous.x,
            event.clientY - previous.y,
            size,
            latest.current.world,
          ),
        )
      }
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    },
    onPointerUp(event: React.PointerEvent<HTMLElement>) {
      pointers.current.delete(event.pointerId)
      if (pointers.current.size === 0) panning.current = false
    },
  }

  return { cameraRef, percent, zoomBy, reset, fit, panByKeys, panToKeepVisible, handlers }
}
