import type { RetroThrowKind } from '@sprintkit/shared'

interface ThrowIconProps {
  kind: RetroThrowKind
  className?: string
}

const STROKE = 'var(--foreground)'

const ARTWORK: Record<RetroThrowKind, React.ReactNode> = {
  'paper-plane': (
    <>
      <path
        d="M3 11.5 21 3l-5 18-5.2-6.3L3 11.5Z"
        fill="var(--surface)"
        stroke={STROKE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M21 3 10.8 14.7 11 20l3-3.5"
        fill="none"
        stroke={STROKE}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  'paper-ball': (
    <>
      <path
        d="M12 3.5c3 0 5.3 1.4 6.4 3.6 1.3 2.4.8 5.6-.4 7.8-1.2 2.3-3.4 5.1-6 5.1s-5.2-1.4-6.3-3.8c-1.2-2.5-.8-5.3.5-7.6C7.4 5 9.3 3.5 12 3.5Z"
        fill="var(--surface)"
        stroke={STROKE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M8 8l3 2-1 3 3 1M14 7l-1 3 3 1-1 3"
        fill="none"
        stroke={STROKE}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  tomato: (
    <>
      <circle cx="12" cy="13.5" r="8" fill="var(--danger)" stroke={STROKE} strokeWidth="1.6" />
      <path
        d="M12 5.5l-2.5 2.2 2.5-.3 2.5.3L12 5.5ZM12 5.5 12 3"
        fill="var(--olive)"
        stroke={STROKE}
        strokeWidth="1.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M8 11.5c.6-1.2 1.4-1.8 2.4-2"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </>
  ),
  confetti: (
    <>
      <path
        d="M3 21l5-13 8 8-13 5Z"
        fill="var(--avatar-peach)"
        stroke={STROKE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="15" cy="5" r="1.4" fill="var(--primary)" />
      <circle cx="20" cy="9" r="1.4" fill="var(--danger)" />
      <circle cx="19" cy="15" r="1.2" fill="var(--olive)" />
      <rect
        x="10"
        y="3"
        width="3"
        height="1.8"
        rx=".6"
        fill="var(--avatar-blue)"
        transform="rotate(25 11.5 4)"
      />
    </>
  ),
}

export function ThrowIcon({ kind, className = 'size-6' }: ThrowIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      {ARTWORK[kind]}
    </svg>
  )
}
