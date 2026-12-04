import type { RoomKind } from '@sprintkit/shared'
import { ClipboardList, Spade } from 'lucide-react'
import { useCopy } from '../../hooks/use-copy.ts'

interface ModePickerProps {
  value: RoomKind
  onChange: (kind: RoomKind) => void
}

const MODE_ICONS = { poker: Spade, retro: ClipboardList } as const

// Toggle buttons rather than a native select or radio: same look and behavior on every system.
export function ModePicker({ value, onChange }: ModePickerProps) {
  const copy = useCopy()
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 p-0 text-[0.8125rem] font-medium">{copy.modes.label}</legend>
      <div className="grid grid-cols-2 gap-2">
        {(['poker', 'retro'] as const).map((kind) => {
          const selected = kind === value
          const Icon = MODE_ICONS[kind]
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(kind)}
              className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-md border px-3.5 text-left text-[0.8125rem] ${
                selected
                  ? 'border-primary bg-accent text-primary'
                  : 'border-border-strong bg-surface text-foreground hover:bg-accent'
              }`}
            >
              <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              {copy.modes[kind]}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
