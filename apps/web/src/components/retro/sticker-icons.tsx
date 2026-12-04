import type { RetroStickerKind } from '@sprintkit/shared'

interface StickerIconProps {
  kind: RetroStickerKind
  className?: string
}

const STROKE = 'var(--foreground)'

// Own drawings instead of emoji, so every sticker looks the same on every OS and browser.
const ARTWORK: Record<RetroStickerKind, React.ReactNode> = {
  agree: (
    <>
      <path
        d="M8 21V11l4-8c1.7 0 2.7 1.2 2.4 3L14 10h5.5c1.2 0 2 1 1.8 2.2l-1.2 7c-.2 1.1-1 1.8-2.1 1.8H8Z"
        fill="var(--avatar-mint)"
        stroke={STROKE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <rect
        x="3"
        y="11"
        width="5"
        height="10"
        rx="1"
        fill="var(--primary)"
        stroke={STROKE}
        strokeWidth="1.6"
      />
    </>
  ),
  important: (
    <>
      <circle cx="12" cy="12" r="10" fill="var(--danger)" stroke={STROKE} strokeWidth="1.6" />
      <rect x="10.5" y="5.5" width="3" height="8" rx="1.5" fill="var(--primary-foreground)" />
      <circle cx="12" cy="17.5" r="1.8" fill="var(--primary-foreground)" />
    </>
  ),
  love: (
    <path
      d="M12 21s-8-4.9-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 6.1-8 11-8 11Z"
      fill="var(--avatar-rose)"
      stroke={STROKE}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  ),
  funny: (
    <>
      <circle cx="12" cy="12" r="10" fill="var(--avatar-peach)" stroke={STROKE} strokeWidth="1.6" />
      <path
        d="M7 9.5l3 1.2M17 9.5l-3 1.2"
        stroke={STROKE}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M6.5 13h11c0 3.3-2.5 5.5-5.5 5.5S6.5 16.3 6.5 13Z"
        fill="var(--primary-foreground)"
        stroke={STROKE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </>
  ),
  celebrate: (
    <>
      <path
        d="M3 21l5-13 8 8-13 5Z"
        fill="var(--avatar-olive)"
        stroke={STROKE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M14 4v2M19 8h2M17 12l2 1M11 3l1 2"
        stroke="var(--primary)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="19" cy="4" r="1.2" fill="var(--danger)" />
      <circle cx="21" cy="14" r="1.2" fill="var(--avatar-blue)" stroke={STROKE} strokeWidth="1" />
    </>
  ),
  confused: (
    <>
      <circle cx="12" cy="12" r="10" fill="var(--avatar-lilac)" stroke={STROKE} strokeWidth="1.6" />
      <path
        d="M9 9.5a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.1-1.5 2.4"
        fill="none"
        stroke={STROKE}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="12" cy="17.5" r="1.3" fill={STROKE} />
    </>
  ),
  look: (
    <>
      <ellipse
        cx="7.5"
        cy="12"
        rx="5"
        ry="6.5"
        fill="var(--primary-foreground)"
        stroke={STROKE}
        strokeWidth="1.6"
      />
      <ellipse
        cx="16.5"
        cy="12"
        rx="5"
        ry="6.5"
        fill="var(--primary-foreground)"
        stroke={STROKE}
        strokeWidth="1.6"
      />
      <circle cx="9" cy="13" r="2.2" fill="var(--primary)" />
      <circle cx="18" cy="13" r="2.2" fill="var(--primary)" />
    </>
  ),
}

export function StickerIcon({ kind, className = 'size-5' }: StickerIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      {ARTWORK[kind]}
    </svg>
  )
}
