import {
  type ErrorCode,
  RETRO_THROW_COOLDOWN_MS,
  RETRO_THROW_KINDS,
  type RetroThrowKind,
  type RetroThrowPayload,
  type RetroThrowPoint,
} from '@sprintkit/shared'
import { Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { moveAim, resolveThrowPath } from '../../lib/retro-throw-aim.ts'
import { throwCooldownRemainingMs } from '../../lib/retro-throw-cooldown.ts'
import { type ThrowFailureNotice, throwFailureNotice } from '../../lib/retro-throw-feedback.ts'
import { toBoardPoint } from '../../lib/retro-throw-geometry.ts'
import { Button } from '../ui/button.tsx'
import { StableLabel } from '../ui/stable-label.tsx'
import { ThrowIcon } from './throw-icons.tsx'

interface RetroThrowTrayProps {
  throwsEnabled: boolean
  isFacilitator: boolean
  muted: boolean
  onToggleMuted: () => void
  onToggleThrows: (enabled: boolean) => void
  onThrow: (input: RetroThrowPayload) => Promise<ErrorCode | 'NETWORK' | null>
}

// The board the points are normalized to is the viewport, because the throw layer covers it.
function viewportPoint(clientX: number, clientY: number): RetroThrowPoint {
  return toBoardPoint(
    { x: clientX, y: clientY },
    { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight },
  )
}

export function RetroThrowTray({
  throwsEnabled,
  isFacilitator,
  muted,
  onToggleMuted,
  onToggleThrows,
  onThrow,
}: RetroThrowTrayProps) {
  const copy = useCopy()
  const [armed, setArmed] = useState<RetroThrowKind | null>(null)
  const [named, setNamed] = useState(false)
  const [aim, setAim] = useState<RetroThrowPoint>({ x: 0.5, y: 0.5 })
  const [aimMoved, setAimMoved] = useState(false)
  const [dragStart, setDragStart] = useState<RetroThrowPoint | null>(null)
  const [lastThrowAt, setLastThrowAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [notice, setNotice] = useState<ThrowFailureNotice | null>(null)

  const cooldownMs = throwCooldownRemainingMs(lastThrowAt, now)
  const canThrow = throwsEnabled && cooldownMs === 0

  useEffect(() => {
    if (lastThrowAt === null) return
    const ticker = setInterval(() => setNow(Date.now()), 200)
    const stopTicking = setTimeout(() => clearInterval(ticker), RETRO_THROW_COOLDOWN_MS + 100)
    return () => {
      clearInterval(ticker)
      clearTimeout(stopTicking)
    }
  }, [lastThrowAt])

  function disarm() {
    setArmed(null)
    setDragStart(null)
    setAim({ x: 0.5, y: 0.5 })
    setAimMoved(false)
  }

  useEffect(() => {
    if (throwsEnabled) {
      setNotice(null)
      return
    }
    setArmed(null)
    setDragStart(null)
    setAim({ x: 0.5, y: 0.5 })
    setAimMoved(false)
  }, [throwsEnabled])

  useEffect(() => {
    if (cooldownMs === 0) setNotice(null)
  }, [cooldownMs])

  function startCooldown() {
    const moment = Date.now()
    setLastThrowAt(moment)
    setNow(moment)
  }

  async function sendThrow(kind: RetroThrowKind, start: RetroThrowPoint, end: RetroThrowPoint) {
    const path = resolveThrowPath(kind, start, end)
    disarm()
    if (!path) return
    const failure = await onThrow({ kind, ...path, named })
    if (failure === null) {
      setNotice(null)
      startCooldown()
      return
    }
    const next = throwFailureNotice(failure)
    setNotice(next)
    // The server said to slow down, so the controls pause for a moment instead of inviting another refusal.
    if (failure === 'RATE_LIMITED') startCooldown()
  }

  // Captured before the focused button sees the key, so Enter throws at the aim instead of toggling the button.
  useEffect(() => {
    if (!armed) return
    const kind = armed
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        disarm()
      } else if (event.key === 'Enter') {
        event.preventDefault()
        event.stopPropagation()
        void sendThrow(kind, aim, aim)
      } else if (event.key.startsWith('Arrow')) {
        event.preventDefault()
        setAim((current) => moveAim(current, event.key))
        setAimMoved(true)
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  })

  return (
    <section
      aria-label={copy.retro.throwTray}
      className={`mt-4 rounded-md border border-border bg-surface px-3 py-2 ${armed ? 'relative z-[60]' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-muted-foreground">{copy.retro.throwTray}</span>
        {RETRO_THROW_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={armed === kind}
            aria-label={copy.retro.throwNames[kind]}
            title={copy.retro.throwNames[kind]}
            disabled={!canThrow}
            onClick={() => (armed === kind ? disarm() : setArmed(kind))}
            className={`inline-flex size-11 cursor-pointer items-center justify-center rounded-md border disabled:cursor-not-allowed disabled:opacity-60 ${
              armed === kind
                ? 'border-primary bg-accent'
                : 'border-border-strong bg-surface hover:bg-accent'
            }`}
          >
            <ThrowIcon kind={kind} />
          </button>
        ))}
        <button
          type="button"
          role="switch"
          aria-checked={named}
          onClick={() => setNamed(!named)}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-[0.8125rem] ${
            named
              ? 'border-primary bg-accent text-primary'
              : 'border-border-strong bg-surface text-foreground hover:bg-accent'
          }`}
        >
          <span
            className={`size-2.5 rounded-full ${named ? 'bg-primary' : 'border border-border-strong'}`}
            aria-hidden="true"
          />
          {copy.retro.throwWithName}
        </button>
        <Button variant="ghost" aria-pressed={muted} onClick={onToggleMuted}>
          {muted ? (
            <VolumeX className="size-4" aria-hidden="true" />
          ) : (
            <Volume2 className="size-4" aria-hidden="true" />
          )}
          <StableLabel
            labels={[copy.retro.muteThrows, copy.retro.unmuteThrows]}
            current={muted ? copy.retro.unmuteThrows : copy.retro.muteThrows}
          />
        </Button>
        {isFacilitator && (
          <button
            type="button"
            role="switch"
            aria-checked={throwsEnabled}
            onClick={() => onToggleThrows(!throwsEnabled)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border-strong bg-surface px-3 text-[0.8125rem] hover:bg-accent"
          >
            <span
              className={`size-2.5 shrink-0 rounded-full ${throwsEnabled ? 'bg-primary' : 'border border-border-strong'}`}
              aria-hidden="true"
            />
            <StableLabel
              labels={[copy.retro.throwsOn, copy.retro.throwsOff]}
              current={throwsEnabled ? copy.retro.throwsOn : copy.retro.throwsOff}
            />
          </button>
        )}
        {(!throwsEnabled || notice) && !armed && (
          <span role="status" className="text-[0.8125rem] text-muted-foreground">
            {!throwsEnabled
              ? copy.retro.throwsOffNotice
              : notice === 'tooFast'
                ? copy.retro.throwTooFast
                : copy.retro.throwFailed}
          </span>
        )}
      </div>

      {armed && (
        <>
          <div
            role="presentation"
            className="fixed inset-0 z-50 cursor-crosshair touch-none"
            onPointerDown={(event) => setDragStart(viewportPoint(event.clientX, event.clientY))}
            onPointerUp={(event) => {
              const end = viewportPoint(event.clientX, event.clientY)
              void sendThrow(armed, dragStart ?? end, end)
            }}
            onPointerCancel={disarm}
          />
          <p
            role="status"
            className="pointer-events-none fixed bottom-6 left-1/2 z-[60] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-md border border-border-strong bg-surface px-4 py-2 text-center text-[0.8125rem] shadow-small-card"
          >
            {copy.retro.throwAim}. {copy.retro.throwAimKeyboard}
          </p>
          {aimMoved && (
            <span
              aria-hidden="true"
              className="pointer-events-none fixed z-[55] size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary"
              style={{ left: `${aim.x * 100}%`, top: `${aim.y * 100}%` }}
            />
          )}
        </>
      )}
    </section>
  )
}
