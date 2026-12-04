import { MAX_RETRO_CARD_LENGTH, type RetroCardView, type RetroColumn } from '@sprintkit/shared'
import { Plus } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { Button } from '../ui/button.tsx'
import { RetroCard } from './retro-card.tsx'

interface RetroColumnProps {
  column: RetroColumn
  cards: RetroCardView[]
  stage: 'writing' | 'discussing'
  canModerate: boolean
  onAdd: (column: RetroColumn, text: string, anonymous: boolean) => void
  onEdit: (cardId: string, text: string) => void
  onDelete: (cardId: string) => void
  onPick: (cardId: string, picked: boolean) => void
}

export function RetroColumnView({
  column,
  cards,
  stage,
  canModerate,
  onAdd,
  onEdit,
  onDelete,
  onPick,
}: RetroColumnProps) {
  const copy = useCopy()
  const [text, setText] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const title = copy.retro.columns[column]

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    onAdd(column, trimmed, anonymous)
    setText('')
  }

  return (
    <section aria-labelledby={`retro-${column}`} className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={`retro-${column}`} className="font-serif text-2xl leading-tight">
          {title}
        </h2>
        <span className="font-mono text-xs text-muted-foreground">
          {copy.retro.cardsCount(cards.length)}
        </span>
      </div>

      {stage === 'writing' && (
        <form className="mt-4 flex flex-col gap-2" onSubmit={handleSubmit}>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={MAX_RETRO_CARD_LENGTH}
            placeholder={copy.retro.addPlaceholder}
            aria-label={copy.retro.addLabel(title)}
            autoComplete="off"
            className="h-12 w-full rounded-md border border-border-strong bg-surface px-4 text-base text-foreground placeholder:text-muted-foreground"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={anonymous}
              onClick={() => setAnonymous(!anonymous)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-[0.8125rem] ${
                anonymous
                  ? 'border-primary bg-accent text-primary'
                  : 'border-border-strong bg-surface text-foreground hover:bg-accent'
              }`}
            >
              <span
                className={`size-2.5 rounded-full ${anonymous ? 'bg-primary' : 'border border-border-strong'}`}
                aria-hidden="true"
              />
              {anonymous ? copy.retro.anonymous : copy.retro.anonymousHint}
            </button>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-muted-foreground">
                {copy.retro.charactersLeft(MAX_RETRO_CARD_LENGTH - text.length)}
              </span>
              <Button type="submit" variant="primary" disabled={!text.trim()}>
                <Plus className="size-4" aria-hidden="true" />
                {copy.retro.add}
              </Button>
            </div>
          </div>
        </form>
      )}

      {cards.length === 0 ? (
        <p className="mt-4 text-[0.8125rem] text-muted-foreground">{copy.retro.emptyColumn}</p>
      ) : (
        <ul className="m-0 mt-4 flex flex-col gap-3 p-0">
          {cards.map((card) => (
            <RetroCard
              key={card.id}
              card={card}
              stage={stage}
              canModerate={canModerate}
              onEdit={onEdit}
              onDelete={onDelete}
              onPick={onPick}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
