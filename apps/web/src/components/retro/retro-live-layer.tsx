import {
  type BaseParticipantView,
  type CanvasPoint,
  type RetroLiveFrame,
  type RetroLiveItem,
  retroLiveItemKey,
} from '@sprintkit/shared'
import { type RefObject, useEffect, useRef } from 'react'
import { avatarDataUriOf } from '../../lib/avatar.ts'
import type { RetroLiveBus } from '../../lib/retro-live-bus.ts'
import { easeToward } from '../../lib/retro-live-sampling.ts'

export interface LiveDragTarget {
  origin: CanvasPoint
  followers: string[]
}

interface RetroLiveLayerProps {
  bus: RetroLiveBus
  unit: number
  participants: BaseParticipantView[]
  viewerId: string
  showCursors: boolean
  reducedMotion: boolean
  resolveDrag: (item: RetroLiveItem) => LiveDragTarget | null
  isHeldHere: (itemKey: string) => boolean
  zoomRef: RefObject<{ scale: number }>
}

interface CursorNode {
  element: HTMLDivElement
  current: CanvasPoint
  target: CanvasPoint
  movedAt: number
}

interface DragNode {
  followers: string[]
  origin: CanvasPoint
  current: CanvasPoint
  target: CanvasPoint
}

const IDLE_FADE_MS = 3000

function buildCursorElement(participant: BaseParticipantView | undefined): HTMLDivElement {
  const element = document.createElement('div')
  element.setAttribute('aria-hidden', 'true')
  element.className =
    'pointer-events-none absolute top-0 left-0 z-40 flex items-center gap-1 transition-opacity duration-300'
  const image = document.createElement('img')
  image.src = avatarDataUriOf(participant?.avatarSeed ?? '')
  image.alt = ''
  image.draggable = false
  image.className = 'size-6 rounded-full border-2 border-surface shadow-small-card'
  const label = document.createElement('span')
  label.textContent = participant?.name ?? ''
  label.className =
    'max-w-28 truncate rounded-full bg-surface px-2 py-0.5 text-xs shadow-small-card'
  element.append(image, label)
  return element
}

/**
 * Remote cursors and remote drags. Both are driven by refs and requestAnimationFrame, so a live
 * frame never causes React to render the cards. A dragged card is moved with a transform on top of
 * its committed position, so clearing the transform puts it back exactly where the state says.
 */
export function RetroLiveLayer({
  bus,
  unit,
  participants,
  viewerId,
  showCursors,
  reducedMotion,
  resolveDrag,
  isHeldHere,
  zoomRef,
}: RetroLiveLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null)
  const latest = useRef({ unit, participants, viewerId, showCursors, reducedMotion })
  const resolvers = useRef({ resolveDrag, isHeldHere })
  latest.current = { unit, participants, viewerId, showCursors, reducedMotion }
  resolvers.current = { resolveDrag, isHeldHere }

  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    const cursors = new Map<string, CursorNode>()
    const drags = new Map<string, DragNode>()
    let frameRequest = 0
    let lastPaint = performance.now()

    function elementOf(key: string): HTMLElement | null {
      return document.querySelector<HTMLElement>(`[data-live-key="${CSS.escape(key)}"]`)
    }

    function clearTransform(keys: string[]) {
      for (const key of keys) {
        const element = elementOf(key)
        if (element) element.style.transform = ''
      }
    }

    function onFrame(frame: RetroLiveFrame) {
      const { participants: people, viewerId: me, showCursors: visible } = latest.current
      const now = performance.now()

      const seen = new Set<string>()
      if (visible) {
        for (const cursor of frame.cursors) {
          if (cursor.participantId === me) continue
          seen.add(cursor.participantId)
          const existing = cursors.get(cursor.participantId)
          if (existing) {
            if (existing.target.x !== cursor.x || existing.target.y !== cursor.y) {
              existing.movedAt = now
              existing.element.style.opacity = '1'
            }
            existing.target = { x: cursor.x, y: cursor.y }
            continue
          }
          const element = buildCursorElement(
            people.find((participant) => participant.id === cursor.participantId),
          )
          layer?.append(element)
          cursors.set(cursor.participantId, {
            element,
            current: { x: cursor.x, y: cursor.y },
            target: { x: cursor.x, y: cursor.y },
            movedAt: now,
          })
        }
      }
      for (const [id, node] of cursors) {
        if (seen.has(id)) continue
        node.element.remove()
        cursors.delete(id)
      }

      const live = new Set<string>()
      for (const drag of frame.drags) {
        const key = retroLiveItemKey(drag.item)
        // The person dragging already sees their own drag, locally and without delay.
        if (resolvers.current.isHeldHere(key)) continue
        const resolved = resolvers.current.resolveDrag(drag.item)
        if (!resolved) continue
        live.add(key)
        const existing = drags.get(key)
        if (existing) {
          existing.target = { x: drag.x, y: drag.y }
        } else {
          drags.set(key, {
            followers: resolved.followers,
            origin: resolved.origin,
            current: resolved.origin,
            target: { x: drag.x, y: drag.y },
          })
        }
      }
      for (const [key, node] of drags) {
        if (live.has(key)) continue
        clearTransform(node.followers)
        drags.delete(key)
      }
    }

    function paint(time: number) {
      const elapsed = time - lastPaint
      lastPaint = time
      const { unit: scale, reducedMotion: snap } = latest.current
      // The layer sits inside the zoomed world, so the inverse scale keeps avatars the same size on screen.
      const zoom = zoomRef.current.scale
      for (const node of cursors.values()) {
        node.current = easeToward(node.current, node.target, elapsed, snap)
        node.element.style.transformOrigin = '0 0'
        node.element.style.transform = `translate(${node.current.x * scale}px, ${node.current.y * scale}px) scale(${1 / zoom})`
        if (time - node.movedAt > IDLE_FADE_MS) node.element.style.opacity = '0.35'
      }
      for (const node of drags.values()) {
        node.current = easeToward(node.current, node.target, elapsed, snap)
        const shift = `translate(${(node.current.x - node.origin.x) * scale}px, ${(node.current.y - node.origin.y) * scale}px)`
        for (const key of node.followers) {
          const element = elementOf(key)
          if (element) element.style.transform = shift
        }
      }
      frameRequest = requestAnimationFrame(paint)
    }

    const unsubscribe = bus.subscribe(onFrame)
    frameRequest = requestAnimationFrame(paint)
    return () => {
      unsubscribe()
      cancelAnimationFrame(frameRequest)
      for (const node of drags.values()) clearTransform(node.followers)
      for (const node of cursors.values()) node.element.remove()
    }
  }, [bus])

  return <div ref={layerRef} className="pointer-events-none absolute inset-0 overflow-hidden" />
}
