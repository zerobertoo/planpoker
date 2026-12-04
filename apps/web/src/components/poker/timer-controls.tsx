import { TIMER_PRESET_SECONDS, type TimerView } from '@sprintkit/shared'
import { Timer, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { useTimerCountdown } from '../../hooks/use-timer-countdown.ts'
import { Button } from '../ui/button.tsx'

export function formatClock(remainingMs: number): string {
  const totalSeconds = Math.ceil(remainingMs / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

interface TimerDisplayProps {
  timer: TimerView
}

// The ticking digits are hidden from screen readers: the notice below speaks only at 10 seconds and at zero.
export function TimerDisplay({ timer }: TimerDisplayProps) {
  const copy = useCopy()
  const countdown = useTimerCountdown(timer)
  const [announcement, setAnnouncement] = useState('')
  const announced = useRef<'ending' | 'done' | null>(null)

  const remainingMs = countdown?.remainingMs ?? timer.durationMs
  const ending = countdown?.ending ?? false
  const done = remainingMs === 0

  useEffect(() => {
    announced.current = null
    setAnnouncement('')
  }, [timer])

  useEffect(() => {
    if (done && announced.current !== 'done') {
      announced.current = 'done'
      setAnnouncement(copy.timer.timeIsUp)
    } else if (ending && announced.current === null) {
      announced.current = 'ending'
      setAnnouncement(copy.timer.tenSecondsLeft)
    }
  }, [ending, done, copy])

  return (
    <div className="flex flex-col items-center gap-1">
      <span
        className={`inline-flex items-center gap-2 rounded-sm border px-3 py-1 font-mono text-sm ${
          ending || done ? 'border-danger text-danger' : 'border-border-strong text-foreground'
        }`}
      >
        <Timer className="size-4" aria-hidden="true" />
        <span aria-hidden="true">{formatClock(remainingMs)}</span>
        {(ending || done) && (
          <span aria-hidden="true" className="text-xs">
            {done ? copy.timer.timeIsUp : copy.timer.endingSoon}
          </span>
        )}
      </span>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </div>
  )
}

interface TimerPickerProps {
  running: boolean
  onStart: (seconds: number) => void
  onStop: () => void
}

function labelFor(seconds: number, copy: ReturnType<typeof useCopy>): string {
  return seconds < 60 ? copy.timer.seconds(seconds) : copy.timer.minutes(seconds / 60)
}

// A group of toggle buttons rather than a native select: same look and behavior on every system.
export function TimerPicker({ running, onStart, onStop }: TimerPickerProps) {
  const copy = useCopy()
  const [open, setOpen] = useState(false)

  if (running) {
    return (
      <Button variant="outline" onClick={onStop}>
        <X className="size-4" aria-hidden="true" />
        {copy.timer.stop}
      </Button>
    )
  }

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Timer className="size-4" aria-hidden="true" />
        {copy.timer.start}
      </Button>
    )
  }

  return (
    <fieldset className="m-0 flex max-w-[16rem] min-w-0 flex-wrap items-center justify-center gap-1 border-0 p-0">
      <legend className="sr-only">{copy.timer.label}</legend>
      {TIMER_PRESET_SECONDS.map((seconds) => (
        <Button
          key={seconds}
          variant="outline"
          className="min-w-11 px-2 font-mono text-xs"
          onClick={() => {
            onStart(seconds)
            setOpen(false)
          }}
        >
          {labelFor(seconds, copy)}
        </Button>
      ))}
      <Button
        variant="ghost"
        size="icon"
        aria-label={copy.timer.close}
        title={copy.timer.close}
        onClick={() => setOpen(false)}
      >
        <X className="size-4" aria-hidden="true" />
      </Button>
    </fieldset>
  )
}
