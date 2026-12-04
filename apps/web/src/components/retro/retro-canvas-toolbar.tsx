import { Maximize, MousePointer2, ZoomIn, ZoomOut } from 'lucide-react'
import { useCopy } from '../../hooks/use-copy.ts'

interface RetroCanvasToolbarProps {
  percent: number
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
  onFit: () => void
  showCursorToggle: boolean
  cursorsHidden: boolean
  onToggleCursors: () => void
}

const BUTTON_CLASSES =
  'inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-foreground hover:bg-accent'

export function RetroCanvasToolbar({
  percent,
  onZoomIn,
  onZoomOut,
  onReset,
  onFit,
  showCursorToggle,
  cursorsHidden,
  onToggleCursors,
}: RetroCanvasToolbarProps) {
  const copy = useCopy()
  const camera = copy.retro.canvas.camera
  return (
    <div
      role="toolbar"
      aria-label={camera.toolbar}
      className="absolute right-4 bottom-4 z-50 flex items-center gap-1 rounded-full border border-border-strong bg-surface p-1 shadow-small-card"
    >
      {showCursorToggle && (
        <button
          type="button"
          aria-pressed={cursorsHidden}
          aria-label={cursorsHidden ? copy.retro.canvas.showCursors : copy.retro.canvas.hideCursors}
          title={cursorsHidden ? copy.retro.canvas.showCursors : copy.retro.canvas.hideCursors}
          onClick={onToggleCursors}
          className={`${BUTTON_CLASSES} ${cursorsHidden ? 'text-muted-foreground' : ''}`}
        >
          <MousePointer2 className="size-4" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        aria-label={camera.zoomOut}
        title={camera.zoomOut}
        onClick={onZoomOut}
        className={BUTTON_CLASSES}
      >
        <ZoomOut className="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={camera.resetZoom(percent)}
        title={camera.resetZoom(percent)}
        onClick={onReset}
        className="inline-flex min-w-12 cursor-pointer items-center justify-center rounded-full px-2 font-mono text-xs hover:bg-accent"
        style={{ minHeight: '2rem' }}
      >
        {percent}%
      </button>
      <button
        type="button"
        aria-label={camera.zoomIn}
        title={camera.zoomIn}
        onClick={onZoomIn}
        className={BUTTON_CLASSES}
      >
        <ZoomIn className="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={camera.fit}
        title={camera.fit}
        onClick={onFit}
        className={BUTTON_CLASSES}
      >
        <Maximize className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
