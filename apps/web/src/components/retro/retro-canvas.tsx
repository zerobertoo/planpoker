import {
  CANVAS_CARD_HEIGHT,
  CANVAS_CARD_WIDTH,
  type RetroCardView,
  type RetroColumnDef,
  type RetroStickerKind,
} from '@sprintkit/shared'
import { GripVertical } from 'lucide-react'
import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import {
  dragPosition,
  moveByKey,
  visibleCanvasHeight,
  worldSize,
} from '../../lib/retro-canvas-geometry.ts'
import { RetroCard } from './retro-card.tsx'

interface RetroCanvasProps {
  columns: RetroColumnDef[]
  cards: RetroCardView[]
  stage: 'writing' | 'discussing'
  canArrange: boolean
  canModerate: boolean
  onMove: (cardId: string, x: number, y: number) => void
  onEdit: (cardId: string, text: string) => void
  onDelete: (cardId: string) => void
  onPick: (cardId: string, picked: boolean) => void
  onSetVisibility: (cardId: string, anonymous: boolean) => void
  onSetSticker: (cardId: string, kind: RetroStickerKind, on: boolean) => void
}

interface Carrying {
  cardId: string
  x: number
  y: number
}

export function RetroCanvas({
  columns,
  cards,
  stage,
  canArrange,
  canModerate,
  onMove,
  onEdit,
  onDelete,
  onPick,
  onSetVisibility,
  onSetSticker,
}: RetroCanvasProps) {
  const copy = useCopy()
  const frameRef = useRef<HTMLFieldSetElement>(null)
  const [frameWidth, setFrameWidth] = useState(0)
  const [carrying, setCarrying] = useState<Carrying | null>(null)
  const [keyboardCarrying, setKeyboardCarrying] = useState<Carrying | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const dragRef = useRef<{ startX: number; startY: number; origin: Carrying } | null>(null)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const observer = new ResizeObserver(() => setFrameWidth(frame.clientWidth))
    observer.observe(frame)
    setFrameWidth(frame.clientWidth)
    return () => observer.disconnect()
  }, [])

  const laneCount = columns.length
  const { unit, width } = worldSize(laneCount, frameWidth || 1)
  const height = visibleCanvasHeight(cards) * unit

  function positionOf(card: RetroCardView): { x: number; y: number } {
    if (carrying?.cardId === card.id) return carrying
    if (keyboardCarrying?.cardId === card.id) return keyboardCarrying
    return card
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, card: RetroCardView) {
    if (!canArrange) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const origin = { cardId: card.id, x: card.x, y: card.y }
    dragRef.current = { startX: event.clientX, startY: event.clientY, origin }
    setCarrying(origin)
  }

  function continueDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag) return
    const next = dragPosition(
      drag.origin,
      { dx: event.clientX - drag.startX, dy: event.clientY - drag.startY },
      unit,
      laneCount,
    )
    setCarrying({ cardId: drag.origin.cardId, ...next })
  }

  function endDrag(card: RetroCardView) {
    const drag = dragRef.current
    dragRef.current = null
    const dropped = carrying
    setCarrying(null)
    if (!drag || !dropped) return
    if (dropped.x === card.x && dropped.y === card.y) return
    onMove(card.id, dropped.x, dropped.y)
    setAnnouncement(copy.retro.canvas.cardMoved(card.text))
  }

  function handleKey(event: React.KeyboardEvent<HTMLButtonElement>, card: RetroCardView) {
    if (!canArrange) return
    if (keyboardCarrying?.cardId !== card.id) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        setKeyboardCarrying({ cardId: card.id, x: card.x, y: card.y })
        setAnnouncement(copy.retro.canvas.grabbed(card.text))
      }
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      setKeyboardCarrying(null)
      setAnnouncement(copy.retro.canvas.cancelled)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const dropped = keyboardCarrying
      setKeyboardCarrying(null)
      onMove(card.id, dropped.x, dropped.y)
      setAnnouncement(copy.retro.canvas.dropped(card.text))
      return
    }
    const next = moveByKey(keyboardCarrying, event.key, event.shiftKey, laneCount)
    if (next) {
      event.preventDefault()
      setKeyboardCarrying({ cardId: card.id, ...next })
    }
  }

  return (
    <fieldset
      ref={frameRef}
      className="table-surface relative m-0 my-8 min-w-0 overflow-x-auto rounded-[2rem] border-0 p-0"
    >
      <legend className="sr-only">{copy.retro.canvas.region}</legend>
      <div className="relative" style={{ width, height }}>
        {columns.map((column, index) => (
          <div
            key={column.id}
            className="absolute top-0 bottom-0 not-first:border-l not-first:border-dashed not-first:border-table-ring"
            style={{ left: index * unit, width: unit }}
          >
            <h2 className="px-4 pt-4 font-serif text-xl leading-tight">{column.title}</h2>
          </div>
        ))}
        {cards.map((card) => {
          const place = positionOf(card)
          const holding = carrying?.cardId === card.id || keyboardCarrying?.cardId === card.id
          return (
            <div
              key={card.id}
              className={`absolute ${holding ? 'z-20' : 'z-10'} ${
                holding ? '' : 'motion-safe:transition-[left,top] motion-safe:duration-150'
              }`}
              style={{
                left: place.x * unit,
                top: place.y * unit,
                width: CANVAS_CARD_WIDTH * unit,
                minHeight: CANVAS_CARD_HEIGHT * unit,
              }}
            >
              {canArrange && (
                <button
                  type="button"
                  aria-label={copy.retro.canvas.handle(card.text)}
                  title={copy.retro.canvas.handle(card.text)}
                  onPointerDown={(event) => startDrag(event, card)}
                  onPointerMove={continueDrag}
                  onPointerUp={() => endDrag(card)}
                  onPointerCancel={() => {
                    dragRef.current = null
                    setCarrying(null)
                  }}
                  onKeyDown={(event) => handleKey(event, card)}
                  className="absolute -top-3 left-1/2 z-10 inline-flex h-6 w-10 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full border border-border-strong bg-surface text-muted-foreground active:cursor-grabbing"
                >
                  <GripVertical className="size-3.5 rotate-90" aria-hidden="true" />
                </button>
              )}
              <ul className="m-0 p-0">
                <RetroCard
                  card={card}
                  stage={stage}
                  canModerate={canModerate}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onPick={onPick}
                  onSetVisibility={onSetVisibility}
                  onSetSticker={onSetSticker}
                />
              </ul>
            </div>
          )
        })}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </fieldset>
  )
}
