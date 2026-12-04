import type { RetroCardView } from '@sprintkit/shared'
import { MAX_RETRO_CARD_LENGTH } from '@sprintkit/shared'
import { Eye, EyeOff, MessageCircle, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { Button } from '../ui/button.tsx'

interface RetroCardProps {
  card: RetroCardView
  stage: 'writing' | 'discussing'
  canModerate: boolean
  onEdit: (cardId: string, text: string) => void
  onDelete: (cardId: string) => void
  onPick: (cardId: string, picked: boolean) => void
  onSetVisibility: (cardId: string, anonymous: boolean) => void
}

export function RetroCard({
  card,
  stage,
  canModerate,
  onEdit,
  onDelete,
  onPick,
  onSetVisibility,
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
      className={`list-none rounded-md border bg-surface p-4 ${
        card.picked ? 'border-primary' : 'border-border-strong'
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
      {card.mine && (
        <Button
          variant="ghost"
          aria-pressed={card.authorName !== null}
          onClick={() => onSetVisibility(card.id, card.authorName !== null)}
        >
          {card.authorName !== null ? (
            <Eye className="size-3.5" aria-hidden="true" />
          ) : (
            <EyeOff className="size-3.5" aria-hidden="true" />
          )}
          {copy.retro.nameOnCard}
        </Button>
      )}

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

      {writing && !editing && (card.mine || canModerate) && (
        <div className="mt-2 flex flex-wrap gap-1">
          {card.mine && (
            <Button
              variant="ghost"
              aria-label={copy.retro.editFor(card.text)}
              onClick={() => {
                setDraft(card.text)
                setEditing(true)
              }}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              {copy.retro.edit}
            </Button>
          )}
          <Button
            variant="ghost"
            aria-label={copy.retro.deleteFor(card.text)}
            onClick={() => onDelete(card.id)}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {copy.retro.delete}
          </Button>
        </div>
      )}
    </li>
  )
}
