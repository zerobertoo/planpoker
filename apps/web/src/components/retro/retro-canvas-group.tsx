import {
  CANVAS_GROUP_HEIGHT,
  CANVAS_GROUP_WIDTH,
  MAX_RETRO_GROUP_TITLE_LENGTH,
  type RetroGroupView,
} from '@sprintkit/shared'
import { GripVertical, Ungroup } from 'lucide-react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'

interface RetroCanvasGroupProps {
  group: RetroGroupView
  place: { x: number; y: number }
  unit: number
  cardCount: number
  canArrange: boolean
  holding: boolean
  dropActive: boolean
  onRename: (groupId: string, title: string) => void
  onDissolve: (groupId: string) => void
  onGrab: (event: PointerEvent<HTMLButtonElement>) => void
  onCarry: (event: PointerEvent<HTMLButtonElement>) => void
  onRelease: () => void
  onCancel: () => void
  onHandleKey: (event: KeyboardEvent<HTMLButtonElement>) => void
}

export function RetroCanvasGroup({
  group,
  place,
  unit,
  cardCount,
  canArrange,
  holding,
  dropActive,
  onRename,
  onDissolve,
  onGrab,
  onCarry,
  onRelease,
  onCancel,
  onHandleKey,
}: RetroCanvasGroupProps) {
  const copy = useCopy()
  const label = group.title || copy.retro.canvas.group.untitled

  function commitTitle(value: string) {
    const trimmed = value.trim()
    if (trimmed !== group.title) onRename(group.id, trimmed)
  }

  return (
    <section
      aria-label={label}
      data-live-key={`group:${group.id}`}
      className={`absolute z-0 rounded-2xl border-2 border-dashed bg-surface/40 ${
        dropActive ? 'border-primary bg-primary/10' : 'border-table-ring'
      } ${holding ? 'z-20' : 'motion-safe:transition-[left,top] motion-safe:duration-150'}`}
      style={{
        left: place.x * unit,
        top: place.y * unit,
        width: CANVAS_GROUP_WIDTH * unit,
        height: CANVAS_GROUP_HEIGHT * unit,
      }}
    >
      <div className="flex items-center gap-1 px-2 pt-1.5">
        {canArrange && (
          <button
            type="button"
            aria-label={copy.retro.canvas.group.move(label)}
            title={copy.retro.canvas.group.move(label)}
            onPointerDown={onGrab}
            onPointerMove={onCarry}
            onPointerUp={onRelease}
            onPointerCancel={onCancel}
            onKeyDown={onHandleKey}
            className="inline-flex h-6 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground active:cursor-grabbing"
          >
            <GripVertical className="size-3.5" aria-hidden="true" />
          </button>
        )}
        {canArrange ? (
          <input
            key={group.title}
            defaultValue={group.title}
            maxLength={MAX_RETRO_GROUP_TITLE_LENGTH}
            aria-label={copy.retro.canvas.group.titleLabel}
            placeholder={copy.retro.canvas.group.titlePlaceholder}
            onBlur={(event) => commitTitle(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur()
            }}
            className="min-w-0 flex-1 truncate border-0 bg-transparent font-serif text-base leading-tight outline-offset-2 placeholder:text-muted-foreground"
          />
        ) : (
          <h3 className="min-w-0 flex-1 truncate font-serif text-base leading-tight">{label}</h3>
        )}
        <span className="shrink-0 font-mono text-xs text-muted-foreground">
          {copy.retro.canvas.group.cardCount(cardCount)}
        </span>
        {canArrange && (
          <button
            type="button"
            aria-label={`${copy.retro.canvas.group.dissolve}: ${label}`}
            title={copy.retro.canvas.group.dissolve}
            onClick={() => onDissolve(group.id)}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
          >
            <Ungroup className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
      {dropActive && (
        <p className="absolute right-3 bottom-2 font-mono text-xs text-primary">
          {copy.retro.canvas.group.dropHint}
        </p>
      )}
    </section>
  )
}
