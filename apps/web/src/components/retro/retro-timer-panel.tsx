import type { TimerView } from '@sprintkit/shared'
import { Plus, Square, Volume2, VolumeX } from 'lucide-react'
import { useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { useTimerCountdown } from '../../hooks/use-timer-countdown.ts'
import { loadTimerMuted, saveTimerMuted } from '../../lib/timer-sound.ts'
import { formatClock } from '../poker/timer-controls.tsx'
import { Button } from '../ui/button.tsx'

interface RetroTimerPanelProps {
  timer: TimerView
  isFacilitator: boolean
  onExtend: (seconds: number) => void
  onStop: () => void
}

const EXTEND_SECONDS = 60
const RING_RADIUS = 52
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

export function RetroTimerPanel({ timer, isFacilitator, onExtend, onStop }: RetroTimerPanelProps) {
  const copy = useCopy()
  const countdown = useTimerCountdown(timer)
  const [muted, setMuted] = useState(() => loadTimerMuted(window.localStorage))

  const remainingMs = countdown?.remainingMs ?? timer.durationMs
  const ending = countdown?.ending ?? false
  const done = remainingMs === 0
  const progress = timer.durationMs > 0 ? remainingMs / timer.durationMs : 0

  function toggleMuted() {
    setMuted(!muted)
    saveTimerMuted(window.localStorage, !muted)
  }

  const tone = ending || done ? 'text-danger' : 'text-primary'

  return (
    <section
      aria-label={copy.timer.label}
      className="flex w-fit max-w-full items-center gap-4 rounded-2xl border border-border-strong bg-surface px-4 py-3 shadow-small-card"
    >
      <div className="relative size-28 shrink-0">
        <svg viewBox="0 0 120 120" className={`size-full -rotate-90 ${tone}`} aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r={RING_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.15"
            strokeWidth="8"
          />
          <circle
            cx="60"
            cy="60"
            r={RING_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - progress)}
            style={{ transition: 'stroke-dashoffset 250ms linear' }}
          />
        </svg>
        <span
          aria-hidden="true"
          className={`absolute inset-0 flex items-center justify-center font-mono text-2xl tabular-nums ${tone}`}
        >
          {formatClock(remainingMs)}
        </span>
      </div>
      <div className="flex flex-col items-start gap-2">
        <p
          role="status"
          className={`font-mono text-xs ${done || ending ? 'text-danger' : 'text-muted-foreground'}`}
        >
          {done ? copy.timer.timeIsUp : ending ? copy.timer.tenSecondsLeft : copy.timer.label}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {isFacilitator && (
            <>
              <Button variant="outline" onClick={() => onExtend(EXTEND_SECONDS)}>
                <Plus className="size-4" aria-hidden="true" />
                {copy.timer.addMinute}
              </Button>
              <Button variant="outline" onClick={onStop}>
                <Square className="size-4" aria-hidden="true" />
                {copy.timer.stop}
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-pressed={muted}
            aria-label={muted ? copy.timer.unmute : copy.timer.mute}
            title={muted ? copy.timer.unmute : copy.timer.mute}
            onClick={toggleMuted}
          >
            {muted ? (
              <VolumeX className="size-4" aria-hidden="true" />
            ) : (
              <Volume2 className="size-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
    </section>
  )
}
