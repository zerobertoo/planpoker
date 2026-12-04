import type { RetroThrowKind, RetroThrownEvent } from '@sprintkit/shared'
import { motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import type { ThrowPlayback } from '../../lib/retro-motion-preference.ts'
import { idsToReleaseWhenSilenced } from '../../lib/retro-throw-feedback.ts'
import { planeExitPoint } from '../../lib/retro-throw-geometry.ts'
import { admitThrow, releaseThrow } from '../../lib/retro-throw-queue.ts'
import { ThrowIcon } from './throw-icons.tsx'

interface RetroThrowLayerProps {
  events: RetroThrownEvent[]
  playback: ThrowPlayback
  onDone: (eventId: string) => void
}

const CONFETTI_TOKENS = ['--primary', '--olive', '--avatar-mint', '--avatar-peach', '--danger']
const SPLAT_TOKENS = ['--danger']
const TRAVEL_SECONDS: Record<RetroThrowKind, number> = {
  'paper-plane': 1.8,
  'paper-ball': 0.8,
  tomato: 0.7,
  confetti: 0.7,
}

function readColors(tokens: string[]): string[] {
  const styles = getComputedStyle(document.documentElement)
  return tokens.map((token) => styles.getPropertyValue(token).trim()).filter(Boolean)
}

function burst(kind: RetroThrowKind, x: number, y: number): void {
  if (kind !== 'tomato' && kind !== 'confetti') return
  void import('canvas-confetti').then(({ default: confetti }) => {
    const splat = kind === 'tomato'
    void confetti({
      particleCount: splat ? 18 : 50,
      spread: splat ? 360 : 70,
      startVelocity: splat ? 14 : 30,
      scalar: splat ? 0.7 : 1,
      origin: { x, y },
      colors: readColors(splat ? SPLAT_TOKENS : CONFETTI_TOKENS),
      disableForReducedMotion: true,
    })
  })
}

function pixelAngle(from: { x: number; y: number }, to: { x: number; y: number }): number {
  const radians = Math.atan2(
    (to.y - from.y) * window.innerHeight,
    (to.x - from.x) * window.innerWidth,
  )
  return (radians * 180) / Math.PI
}

function ThrowSprite({
  event,
  playback,
  onFinished,
}: {
  event: RetroThrownEvent
  playback: Exclude<ThrowPlayback, 'none'>
  onFinished: () => void
}) {
  const { kind, from, to, authorName } = event
  const finished = useRef(false)
  const finish = useCallback(() => {
    if (finished.current) return
    finished.current = true
    onFinished()
  }, [onFinished])

  const label = authorName && (
    <span className="absolute top-full left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-surface px-1.5 py-0.5 font-mono text-xs text-foreground shadow-small-card">
      {authorName}
    </span>
  )
  const sprite = (
    <>
      <ThrowIcon kind={kind} className="size-12" />
      {label}
    </>
  )

  if (playback === 'fade') {
    return (
      <motion.div
        className="absolute"
        style={{ left: `${to.x * 100}%`, top: `${to.y * 100}%`, x: '-50%', y: '-50%' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.2, times: [0, 0.2, 0.7, 1] }}
        onAnimationComplete={finish}
      >
        {sprite}
      </motion.div>
    )
  }

  const isPlane = kind === 'paper-plane'
  const end = isPlane ? planeExitPoint(from, to) : to
  const heading = pixelAngle(from, end)
  return (
    <motion.div
      className="absolute"
      style={{ x: '-50%', y: '-50%' }}
      initial={{
        left: `${from.x * 100}%`,
        top: `${from.y * 100}%`,
        rotate: isPlane ? heading + 45 : 0,
        scale: 0.6,
        opacity: 1,
      }}
      animate={{
        left: `${end.x * 100}%`,
        top: `${end.y * 100}%`,
        rotate: isPlane ? heading + 45 : 360,
        scale: isPlane ? 1 : [0.6, 1.3, 1],
        opacity: isPlane ? 1 : [1, 1, 1, 0],
      }}
      transition={{ duration: TRAVEL_SECONDS[kind], ease: isPlane ? 'linear' : 'easeOut' }}
      onAnimationComplete={() => {
        if (!isPlane) burst(kind, to.x, to.y)
        finish()
      }}
    >
      {sprite}
    </motion.div>
  )
}

// Covers the viewport without catching clicks. Throws only exist here while they play: nothing is kept afterwards.
export function RetroThrowLayer({ events, playback, onDone }: RetroThrowLayerProps) {
  const copy = useCopy()
  const [playing, setPlaying] = useState<RetroThrownEvent[]>([])
  const [announcement, setAnnouncement] = useState('')
  const activeIds = useRef<string[]>([])
  const handled = useRef(new Set<string>())

  useEffect(() => {
    for (const event of events) {
      if (handled.current.has(event.id)) continue
      handled.current.add(event.id)
      if (playback === 'none') {
        onDone(event.id)
        continue
      }
      const outcome = admitThrow(activeIds.current, event.id)
      activeIds.current = outcome.active
      if (!outcome.admitted) {
        onDone(event.id)
        continue
      }
      setPlaying((current) => [...current, event])
      // Only a named throw says who sent it; an anonymous one is not announced at all.
      if (event.authorName) {
        setAnnouncement(
          copy.retro.throwAnnouncement(event.authorName, copy.retro.throwNames[event.kind]),
        )
      }
    }
  }, [events, playback, onDone, copy])

  useEffect(() => {
    const toRelease = idsToReleaseWhenSilenced(playing, playback)
    if (toRelease.length === 0) return
    activeIds.current = []
    setPlaying([])
    for (const id of toRelease) onDone(id)
  }, [playing, playback, onDone])

  const finish = useCallback(
    (eventId: string) => {
      activeIds.current = releaseThrow(activeIds.current, eventId)
      setPlaying((current) => current.filter((event) => event.id !== eventId))
      onDone(eventId)
    },
    [onDone],
  )

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        {playback !== 'none' &&
          playing.map((event) => (
            <ThrowSprite
              key={event.id}
              event={event}
              playback={playback}
              onFinished={() => finish(event.id)}
            />
          ))}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </>
  )
}
