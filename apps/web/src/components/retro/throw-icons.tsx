import { Confetti, PaperPlaneTilt } from '@phosphor-icons/react'
import type { RetroThrowKind } from '@sprintkit/shared'
import { useId } from 'react'

interface ThrowIconProps {
  kind: RetroThrowKind
  className?: string
}

interface ArtworkProps {
  className: string
}

// Phosphor has no crumpled paper, so this one is drawn here; the creases are cut out with a
// mask so the whole ball stays a single color.
function PaperBall({ className }: ArtworkProps) {
  const maskId = useId()
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      color="var(--muted-foreground)"
      aria-hidden="true"
      focusable="false"
    >
      <mask id={maskId}>
        <rect width="24" height="24" fill="white" />
        <path
          d="M8 8l3 2-1 3 3 1M14 7l-1 3 3 1-1 3"
          fill="none"
          stroke="black"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </mask>
      <path
        d="M12 3.5c3 0 5.3 1.4 6.4 3.6 1.3 2.4.8 5.6-.4 7.8-1.2 2.3-3.4 5.1-6 5.1s-5.2-1.4-6.3-3.8c-1.2-2.5-.8-5.3.5-7.6C7.4 5 9.3 3.5 12 3.5Z"
        fill="currentColor"
        mask={`url(#${maskId})`}
      />
    </svg>
  )
}

// Phosphor has no tomato either. Body, leaf and stem share one color, so a gap keeps the leaf
// readable above the body.
function Tomato({ className }: ArtworkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      color="var(--danger)"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M12 9c-4.7 0-8 2.6-8 6 0 3.6 3.6 6.5 8 6.5s8-2.9 8-6.5c0-3.4-3.3-6-8-6Z"
        fill="currentColor"
      />
      <path
        d="M12 6.2 9 4.6l.9 1.9-2.6.4 4.7.9 4.7-.9-2.6-.4.9-1.9-3 1.6ZM12 6V2.5"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ThrowIcon({ kind, className = 'size-6' }: ThrowIconProps) {
  switch (kind) {
    case 'paper-plane':
      return (
        <PaperPlaneTilt
          weight="fill"
          color="var(--primary)"
          className={className}
          aria-hidden="true"
          focusable="false"
        />
      )
    case 'paper-ball':
      return <PaperBall className={className} />
    case 'tomato':
      return <Tomato className={className} />
    case 'confetti':
      return (
        <Confetti
          weight="fill"
          color="var(--olive)"
          className={className}
          aria-hidden="true"
          focusable="false"
        />
      )
  }
}
