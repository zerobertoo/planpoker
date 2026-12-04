import type { RetroCardView, RetroStickerKind } from '@sprintkit/shared'
import { MAX_RETRO_CARD_LENGTH } from '@sprintkit/shared'
import { Eye, EyeOff, MessageCircle, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { Button } from '../ui/button.tsx'
import { RetroStickerStrip } from './retro-sticker-strip.tsx'

interface RetroCardProps {
  card: RetroCardView
  stage: 'writing' | 'discussing'
  canModerate: boolean
  onEdit: (cardId: string, text: string) => void
  onDelete: (cardId: string) => void
  onPick: (cardId: string, picked: boolean) => void
  onSetVisibility: (cardId: string, anonymous: boolean) => void
  onSetSticker: (cardId: string, kind: RetroStickerKind, on: boolean) => void
}

export function RetroCard({
  card,
  stage,
  canModerate,
  onEdit,
  onDelete,
  onPick,
  onSetVisibility,
  onSetSticker,
}: RetroCardProps) {
  const copy = useCopy()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(card.text)
  const writing = stage === 'writing'

  function save() {
    const text = draft.trim()
    if (text && text !== card.text) onEdit(card.id, text)
    setEditing(false)
  }

  return (
    <li
      className={`list-none rounded-md border bg-surface p-4 shadow-small-card motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 ${
        card.picked ? 'border-primary' : 'border-border'
      }`}
    >
      {editing ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            save()
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_RETRO_CARD_LENGTH}
            aria-label={copy.retro.editFor(card.text)}
            className="h-11 w-full rounded-md border border-border-strong bg-surface px-3 text-base text-foreground"
          />
          <div className="flex gap-2">
            <Button type="submit" variant="primary">
              {copy.retro.save}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setDraft(card.text)
                setEditing(false)
              }}
            >
              {copy.retro.cancel}
            </Button>
          </div>
        </form>
      ) : (
        <p className="break-words text-[0.9375rem]">{card.text}</p>
      )}

      <p className="mt-2 font-mono text-xs text-muted-foreground">
        {card.authorName ? copy.retro.byAuthor(card.authorName) : copy.retro.noAuthor}
        {card.mine && ` (${copy.retro.mine})`}
      </p>
      <div className="relative mt-2 flex flex-wrap items-center gap-1">
        <RetroStickerStrip
          stickers={card.stickers}
          onSet={(kind, on) => onSetSticker(card.id, kind, on)}
        />
        <div className="ml-auto flex items-center">
          {card.mine && (
            <Button
              variant="ghost"
              size="icon"
              aria-pressed={card.authorName !== null}
              aria-label={copy.retro.nameOnCard}
              title={copy.retro.nameOnCard}
              onClick={() => onSetVisibility(card.id, card.authorName !== null)}
            >
              {card.authorName !== null ? (
                <Eye className="size-4" aria-hidden="true" />
              ) : (
                <EyeOff className="size-4" aria-hidden="true" />
              )}
            </Button>
          )}
          {writing && !editing && card.mine && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={copy.retro.editFor(card.text)}
              title={copy.retro.edit}
              onClick={() => {
                setDraft(card.text)
                setEditing(true)
              }}
            >
              <Pencil className="size-4" aria-hidden="true" />
            </Button>
          )}
          {writing && !editing && (card.mine || canModerate) && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={copy.retro.deleteFor(card.text)}
              title={copy.retro.delete}
              onClick={() => onDelete(card.id)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {stage === 'discussing' && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button
            variant={card.picked ? 'primary' : 'outline'}
            aria-pressed={card.picked}
            onClick={() => onPick(card.id, !card.picked)}
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            {card.picked ? copy.retro.unpick : copy.retro.pick}
          </Button>
          {card.pickCount > 0 && (
            <span className="font-mono text-xs text-primary" aria-live="polite">
              {copy.retro.wantToTalk(card.pickCount)}
            </span>
          )}
        </div>
      )}
    </li>
  )
}
