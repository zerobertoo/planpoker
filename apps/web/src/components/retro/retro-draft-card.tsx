import type { RetroDraftView } from '@sprintkit/shared'
import { useCopy } from '../../hooks/use-copy.ts'

// Someone else's card while they are still typing it; your own draft is the input itself.
export function RetroDraftCard({ draft }: { draft: RetroDraftView }) {
  const copy = useCopy()
  return (
    <li className="list-none rounded-md border border-dashed border-border-strong bg-surface p-4">
      <p className="break-words text-[0.9375rem] text-muted-foreground">{draft.text}</p>
      <p className="mt-2 font-mono text-xs text-muted-foreground" aria-live="off">
        {draft.authorName ? copy.retro.isTypingNamed(draft.authorName) : copy.retro.isTyping}
      </p>
    </li>
  )
}
