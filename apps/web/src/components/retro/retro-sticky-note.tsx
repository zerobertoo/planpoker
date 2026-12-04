import type { RetroCardView } from '@sprintkit/shared'
import { useCallback, useRef, useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { useDismissOnOutside } from '../../hooks/use-dismiss-on-outside.ts'
import { RetroCard } from './retro-card.tsx'

type RetroCardActions = Omit<Parameters<typeof RetroCard>[0], 'card'>

interface RetroStickyNoteProps extends RetroCardActions {
  card: RetroCardView
  columnIndex: number
}

const NOTE_TONES = [
  'bg-note-green text-note-ink',
  'bg-note-yellow text-note-ink',
  'bg-note-pink text-note-ink',
  'bg-note-blue text-note-ink',
]

export function RetroStickyNote({ card, columnIndex, ...actions }: RetroStickyNoteProps) {
  const copy = useCopy()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  useDismissOnOutside(open, close, rootRef)
  const stickerTotal = card.stickers.reduce((total, sticker) => total + sticker.count, 0)

  return (
    <div ref={rootRef} className="relative size-full">
      <button
        type="button"
        aria-expanded={open}
        aria-label={copy.retro.openNote(card.text)}
        onClick={() => setOpen(!open)}
        className={`flex size-full cursor-pointer flex-col justify-between overflow-hidden rounded-sm p-2 text-left shadow-small-card ${
          NOTE_TONES[columnIndex % NOTE_TONES.length]
        } ${card.picked ? 'outline-2 outline-primary' : ''}`}
      >
        <span className="mt-2 line-clamp-4 break-words text-[0.8125rem] leading-snug">
          {card.text}
        </span>
        <span className="flex items-center justify-between gap-1 font-mono text-xs">
          <span className="truncate">{card.authorName ?? copy.retro.noAuthor}</span>
          {stickerTotal > 0 && <span aria-hidden="true">+{stickerTotal}</span>}
        </span>
      </button>
      {open && (
        <ul className="absolute top-0 left-0 z-40 m-0 w-72 max-w-[80vw] p-0">
          <RetroCard card={card} {...actions} />
        </ul>
      )}
    </div>
  )
}
