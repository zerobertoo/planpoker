import { DECKS, type Deck } from '@planpoker/shared'
import { Check, Layers } from 'lucide-react'
import { useCopy } from '../../hooks/use-copy.ts'

interface DeckPickerProps {
  value: Deck
  onChange: (deck: Deck) => void
}

export function DeckPicker({ value, onChange }: DeckPickerProps) {
  const copy = useCopy()
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 p-0 text-[0.8125rem] font-medium">{copy.home.deckLabel}</legend>
      <div className="grid grid-cols-2 gap-2">
        {DECKS.map((deck) => {
          const selected = deck === value
          return (
            <button
              key={deck}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(deck)}
              className={`flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-md border px-3.5 text-[0.8125rem] ${
                selected
                  ? 'border-primary bg-accent text-primary'
                  : 'border-border-strong bg-surface text-foreground hover:bg-accent'
              }`}
            >
              <span className="flex items-center gap-2">
                <Layers className="size-4" strokeWidth={1.5} aria-hidden="true" />
                {copy.deckNames[deck]}
              </span>
              {selected ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <span className="font-mono text-xs text-muted-foreground">
                  {copy.deckSamples[deck]}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
