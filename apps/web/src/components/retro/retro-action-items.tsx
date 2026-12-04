import {
  type BaseParticipantView,
  MAX_RETRO_ACTION_TEXT_LENGTH,
  type RetroActionItemView,
} from '@sprintkit/shared'
import { Check, Plus, Trash2, UserRound } from 'lucide-react'
import { useCallback, useId, useRef, useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { useDismissOnOutside } from '../../hooks/use-dismiss-on-outside.ts'
import { Avatar } from '../ui/avatar.tsx'
import { Button } from '../ui/button.tsx'

interface RetroActionItemsProps {
  items: RetroActionItemView[]
  participants: BaseParticipantView[]
  canModerate: boolean
  onAdd: (item: { problem: string; action: string; ownerId: string | null }) => void
  onUpdate: (item: {
    id: string
    problem?: string
    action?: string
    ownerId?: string | null
    done?: boolean
  }) => void
  onDelete: (id: string) => void
}

// One grid for the header, the items and the new-item row, so the columns line up.
const ROW_CLASSES = 'grid items-start gap-2 min-[800px]:grid-cols-[2.75rem_1fr_1fr_12rem_11rem]'

const FIELD_CLASSES =
  'min-h-11 w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-[0.8125rem] placeholder:text-muted-foreground'

interface OwnerPickerProps {
  ownerId: string | null
  participants: BaseParticipantView[]
  label: string
  onChange: (ownerId: string | null) => void
}

function OwnerPicker({ ownerId, participants, label, onChange }: OwnerPickerProps) {
  const copy = useCopy()
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  useDismissOnOutside(open, close, rootRef)
  const owner = participants.find(({ id }) => id === ownerId)

  function choose(next: string | null) {
    onChange(next)
    setOpen(false)
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md border border-border bg-surface px-3 text-left text-[0.8125rem] hover:bg-accent"
      >
        {owner ? (
          <Avatar seed={owner.avatarSeed} className="size-6" />
        ) : (
          <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        <span className={`min-w-0 truncate ${owner ? '' : 'text-muted-foreground'}`}>
          {owner ? owner.name : copy.retro.actions.noOwner}
        </span>
      </button>
      {open && (
        <fieldset
          id={menuId}
          className="absolute top-full left-0 z-30 m-0 mt-1 flex max-h-64 w-[min(16rem,calc(100vw-2rem))] min-w-0 flex-col gap-1 overflow-y-auto rounded-md border border-border-strong bg-surface p-1 shadow-small-card"
        >
          <legend className="sr-only">{copy.retro.actions.owner}</legend>
          <button
            type="button"
            aria-pressed={ownerId === null}
            onClick={() => choose(null)}
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-[0.8125rem] hover:bg-accent"
          >
            <UserRound className="size-4 shrink-0" aria-hidden="true" />
            {copy.retro.actions.noOwner}
          </button>
          {participants.map((participant) => (
            <button
              key={participant.id}
              type="button"
              aria-pressed={participant.id === ownerId}
              onClick={() => choose(participant.id)}
              className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-[0.8125rem] hover:bg-accent"
            >
              <Avatar seed={participant.avatarSeed} className="size-6" />
              <span className="min-w-0 truncate">{participant.name}</span>
            </button>
          ))}
        </fieldset>
      )}
    </div>
  )
}

interface TextCellProps {
  value: string
  label: string
  placeholder: string
  onCommit: (value: string) => void
}

// Commits on blur so a half-typed sentence never goes out, and only when it actually changed.
function TextCell({ value, label, placeholder, onCommit }: TextCellProps) {
  const [draft, setDraft] = useState(value)
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setDraft(value)
  }
  return (
    <textarea
      aria-label={label}
      rows={2}
      maxLength={MAX_RETRO_ACTION_TEXT_LENGTH}
      value={draft}
      placeholder={placeholder}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        if (draft.trim() !== value) onCommit(draft)
        else setDraft(value)
      }}
      className={FIELD_CLASSES}
    />
  )
}

function NewActionItemRow({
  participants,
  onAdd,
}: Pick<RetroActionItemsProps, 'participants' | 'onAdd'>) {
  const copy = useCopy()
  const [problem, setProblem] = useState('')
  const [action, setAction] = useState('')
  const [ownerId, setOwnerId] = useState<string | null>(null)
  const canAdd = problem.trim().length > 0 || action.trim().length > 0

  function submit() {
    if (!canAdd) return
    onAdd({ problem, action, ownerId })
    setProblem('')
    setAction('')
    setOwnerId(null)
  }

  return (
    <li className={`${ROW_CLASSES} border-t border-border pt-3`}>
      <span className="hidden min-[800px]:block" aria-hidden="true" />
      <textarea
        aria-label={copy.retro.actions.problem}
        rows={2}
        maxLength={MAX_RETRO_ACTION_TEXT_LENGTH}
        value={problem}
        placeholder={copy.retro.actions.problemPlaceholder}
        onChange={(event) => setProblem(event.target.value)}
        className={FIELD_CLASSES}
      />
      <textarea
        aria-label={copy.retro.actions.action}
        rows={2}
        maxLength={MAX_RETRO_ACTION_TEXT_LENGTH}
        value={action}
        placeholder={copy.retro.actions.actionPlaceholder}
        onChange={(event) => setAction(event.target.value)}
        className={FIELD_CLASSES}
      />
      <OwnerPicker
        ownerId={ownerId}
        participants={participants}
        label={copy.retro.actions.owner}
        onChange={setOwnerId}
      />
      <Button variant="primary" disabled={!canAdd} onClick={submit}>
        <Plus className="size-4" aria-hidden="true" />
        {copy.retro.actions.add}
      </Button>
    </li>
  )
}

export function RetroActionItems({
  items,
  participants,
  canModerate,
  onAdd,
  onUpdate,
  onDelete,
}: RetroActionItemsProps) {
  const copy = useCopy()
  return (
    <section aria-labelledby="retro-actions-heading" className="mb-8">
      <h2 id="retro-actions-heading" className="font-serif text-2xl leading-tight">
        {copy.retro.actions.heading}
      </h2>
      <p className="mt-1 text-[0.8125rem] text-muted-foreground">{copy.retro.actions.hint}</p>
      <div
        aria-hidden="true"
        className={`${ROW_CLASSES} mt-4 hidden font-mono text-xs text-muted-foreground uppercase min-[800px]:grid`}
      >
        <span />
        <span>{copy.retro.actions.problem}</span>
        <span>{copy.retro.actions.action}</span>
        <span>{copy.retro.actions.owner}</span>
        <span />
      </div>
      <ul className="mt-2 flex list-none flex-col gap-3 p-0">
        {items.length === 0 && (
          <li className="text-[0.8125rem] text-muted-foreground">{copy.retro.actions.empty}</li>
        )}
        {items.map((item) => (
          <li key={item.id} className={ROW_CLASSES}>
            <button
              type="button"
              aria-pressed={item.done}
              aria-label={copy.retro.actions.markDone(item.action || item.problem)}
              onClick={() => onUpdate({ id: item.id, done: !item.done })}
              className={`flex size-11 cursor-pointer items-center justify-center rounded-md border ${
                item.done
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border-strong bg-surface hover:bg-accent'
              }`}
            >
              {item.done && <Check className="size-4" aria-hidden="true" />}
            </button>
            <TextCell
              value={item.problem}
              label={copy.retro.actions.problem}
              placeholder={copy.retro.actions.problemPlaceholder}
              onCommit={(problem) => onUpdate({ id: item.id, problem })}
            />
            <TextCell
              value={item.action}
              label={copy.retro.actions.action}
              placeholder={copy.retro.actions.actionPlaceholder}
              onCommit={(action) => onUpdate({ id: item.id, action })}
            />
            <OwnerPicker
              ownerId={item.ownerId}
              participants={participants}
              label={copy.retro.actions.owner}
              onChange={(ownerId) => onUpdate({ id: item.id, ownerId })}
            />
            {item.mine || canModerate ? (
              <Button
                variant="outline"
                aria-label={copy.retro.actions.remove}
                onClick={() => onDelete(item.id)}
                className="min-[800px]:justify-self-end"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <span className="hidden min-[800px]:block" aria-hidden="true" />
            )}
          </li>
        ))}
        <NewActionItemRow participants={participants} onAdd={onAdd} />
      </ul>
    </section>
  )
}
