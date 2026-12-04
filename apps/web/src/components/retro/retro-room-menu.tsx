import type { RetroArrangeMode } from '@sprintkit/shared'
import { Columns3, Lock, LockOpen, MousePointer2, Move, Settings2, Sparkles } from 'lucide-react'
import { useCallback, useId, useRef, useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { useDismissOnOutside } from '../../hooks/use-dismiss-on-outside.ts'
import { Button } from '../ui/button.tsx'
import { StableLabel } from '../ui/stable-label.tsx'

interface RetroRoomMenuProps {
  locked: boolean
  throwsEnabled: boolean
  arrangeMode: RetroArrangeMode
  cursorsEnabled: boolean
  onToggleCursors: () => void
  canEditColumns: boolean
  editingColumns: boolean
  onToggleLocked: () => void
  onToggleThrows: () => void
  onToggleArrangeMode: () => void
  onToggleEditingColumns: () => void
}

const ITEM_CLASSES =
  'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-[0.8125rem] hover:bg-accent'

export function RetroRoomMenu({
  locked,
  throwsEnabled,
  arrangeMode,
  cursorsEnabled,
  onToggleCursors,
  canEditColumns,
  editingColumns,
  onToggleLocked,
  onToggleThrows,
  onToggleArrangeMode,
  onToggleEditingColumns,
}: RetroRoomMenuProps) {
  const copy = useCopy()
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  useDismissOnOutside(open, close, rootRef)

  return (
    <div ref={rootRef} className="relative">
      <Button
        variant="outline"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
      >
        <Settings2 className="size-4" aria-hidden="true" />
        {copy.retro.roomMenu.title}
      </Button>
      {open && (
        <fieldset
          id={menuId}
          className="absolute top-full left-0 z-30 m-0 mt-1 flex w-[min(18rem,calc(100vw-2rem))] min-w-0 flex-col gap-1 rounded-md border border-border-strong bg-surface p-1 shadow-small-card"
        >
          <legend className="sr-only">{copy.retro.roomMenu.title}</legend>
          <button
            type="button"
            aria-pressed={locked}
            onClick={onToggleLocked}
            className={ITEM_CLASSES}
          >
            {locked ? (
              <LockOpen className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <Lock className="size-4 shrink-0" aria-hidden="true" />
            )}
            <StableLabel
              labels={[copy.lock.lock, copy.lock.unlock]}
              current={locked ? copy.lock.unlock : copy.lock.lock}
            />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={throwsEnabled}
            onClick={onToggleThrows}
            className={ITEM_CLASSES}
          >
            <Sparkles className="size-4 shrink-0" aria-hidden="true" />
            <StableLabel
              labels={[copy.retro.throwsOn, copy.retro.throwsOff]}
              current={throwsEnabled ? copy.retro.throwsOn : copy.retro.throwsOff}
            />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={arrangeMode === 'everyone'}
            onClick={onToggleArrangeMode}
            className={ITEM_CLASSES}
          >
            <Move className="size-4 shrink-0" aria-hidden="true" />
            <StableLabel
              labels={[
                copy.retro.canvas.everyoneArranges,
                copy.retro.canvas.onlyFacilitatorArranges,
              ]}
              current={
                arrangeMode === 'everyone'
                  ? copy.retro.canvas.everyoneArranges
                  : copy.retro.canvas.onlyFacilitatorArranges
              }
            />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={cursorsEnabled}
            disabled={arrangeMode === 'everyone'}
            title={
              arrangeMode === 'everyone' ? copy.retro.canvas.cursorsBlockedByArranging : undefined
            }
            onClick={onToggleCursors}
            className={`${ITEM_CLASSES} disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <MousePointer2 className="size-4 shrink-0" aria-hidden="true" />
            <StableLabel
              labels={[copy.retro.canvas.cursorsOn, copy.retro.canvas.cursorsOff]}
              current={cursorsEnabled ? copy.retro.canvas.cursorsOn : copy.retro.canvas.cursorsOff}
            />
          </button>
          {canEditColumns && (
            <button
              type="button"
              aria-pressed={editingColumns}
              onClick={() => {
                onToggleEditingColumns()
                setOpen(false)
              }}
              className={ITEM_CLASSES}
            >
              <Columns3 className="size-4 shrink-0" aria-hidden="true" />
              <StableLabel
                labels={[copy.retro.editColumns, copy.retro.doneEditingColumns]}
                current={editingColumns ? copy.retro.doneEditingColumns : copy.retro.editColumns}
              />
            </button>
          )}
        </fieldset>
      )}
    </div>
  )
}
