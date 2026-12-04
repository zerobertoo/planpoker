import { useCopy } from '../../hooks/use-copy.ts'
import type { RetroViewMode } from '../../lib/retro-view-mode.ts'

interface RetroViewToggleProps {
  mode: RetroViewMode
  onChange: (mode: RetroViewMode) => void
}

const MODES: RetroViewMode[] = ['canvas', 'list']

export function RetroViewToggle({ mode, onChange }: RetroViewToggleProps) {
  const copy = useCopy()
  return (
    <fieldset className="m-0 inline-flex min-w-0 rounded-md border border-border-strong bg-surface p-0.5">
      <legend className="sr-only">{copy.retro.view.label}</legend>
      {MODES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={mode === option}
          onClick={() => onChange(option)}
          className={`inline-flex min-h-10 cursor-pointer items-center rounded-sm px-3 text-[0.8125rem] ${
            mode === option
              ? 'bg-primary text-primary-foreground'
              : 'text-foreground hover:bg-accent'
          }`}
        >
          {copy.retro.view[option]}
        </button>
      ))}
    </fieldset>
  )
}
