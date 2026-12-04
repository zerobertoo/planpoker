import type { ParticipantView } from '@sprintkit/shared'
import { Check, Crown, UserX, WifiOff } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCopy } from '../../hooks/use-copy.ts'
import type { Copy } from '../../lib/i18n/en.ts'
import { avatarColorOf, initialsOf } from '../../lib/round.ts'
import { PlayingCard } from './playing-card.tsx'

export type ExtremeKind = 'lowest' | 'highest' | null

interface SeatProps {
  participant: ParticipantView
  index: number
  isViewer: boolean
  isFacilitator: boolean
  vote: string | undefined
  revealed: boolean
  extreme: ExtremeKind
  // Set only for the facilitator, on someone else who is connected.
  onMakeFacilitator?: () => void
  // Set only for the facilitator, on anyone else, connected or not.
  onRemove?: () => void
}

const FACE_HIDDEN = { backfaceVisibility: 'hidden' } as const

function statusOf(participant: ParticipantView, copy: Copy): string {
  if (!participant.connected) return copy.seat.disconnected
  return participant.hasVoted ? copy.seat.voted : copy.seat.thinking
}

function SeatCard({
  vote,
  revealed,
  index,
  extreme,
  isViewer,
}: Pick<SeatProps, 'vote' | 'revealed' | 'index' | 'extreme' | 'isViewer'>) {
  const reduced = useReducedMotion()

  return (
    <motion.div
      className="relative h-14 w-10 rounded-sm"
      style={{
        perspective: 700,
        outline: extreme ? '2px solid var(--olive)' : undefined,
        outlineOffset: 1,
      }}
      initial={{ opacity: 0, y: reduced ? 0 : isViewer ? 120 : 10, scale: reduced ? 1 : 0.7 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        x: extreme && revealed && !reduced ? [0, -3, 3, -3, 3, 0] : 0,
      }}
      exit={{ opacity: 0, y: reduced ? 0 : 75, rotate: reduced ? 0 : 35, scale: 0.5 }}
      transition={{
        type: 'spring',
        stiffness: 190,
        damping: 19,
        x: { type: 'tween', duration: 0.45, delay: index * 0.1 + 0.55 },
      }}
    >
      <motion.div
        className="relative size-full shadow-small-card"
        style={{ transformStyle: 'preserve-3d', borderRadius: 4 }}
        initial={false}
        animate={{ rotateY: revealed ? 180 : 0 }}
        transition={{ duration: reduced ? 0 : 0.5, delay: revealed && !reduced ? index * 0.1 : 0 }}
      >
        <div className="absolute inset-0" style={FACE_HIDDEN}>
          <PlayingCard back size="seat" />
        </div>
        <div className="absolute inset-0" style={{ ...FACE_HIDDEN, transform: 'rotateY(180deg)' }}>
          {vote ? <PlayingCard value={vote} size="seat" /> : <PlayingCard back size="seat" />}
        </div>
      </motion.div>
    </motion.div>
  )
}

export function Seat({
  participant,
  index,
  isViewer,
  isFacilitator,
  vote,
  revealed,
  extreme,
  onMakeFacilitator,
  onRemove,
}: SeatProps) {
  const copy = useCopy()
  const reduced = useReducedMotion()
  const tag = extreme ? copy.seat[extreme] : isFacilitator ? copy.seat.facilitator : null
  const showCard = participant.hasVoted

  return (
    <motion.div
      className="flex w-28 flex-col items-center text-center"
      initial={{ opacity: 0, y: reduced ? 0 : 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: reduced ? 0 : index * 0.08 }}
    >
      <div className="flex h-14 items-end">
        <AnimatePresence initial={false}>
          {showCard && (
            <SeatCard
              key="vote"
              vote={vote}
              revealed={revealed}
              index={index}
              extreme={extreme}
              isViewer={isViewer}
            />
          )}
        </AnimatePresence>
      </div>
      <div className="relative mt-2 size-11">
        <span
          className="flex size-full items-center justify-center rounded-full font-mono text-xs"
          style={{
            background: `var(--avatar-${avatarColorOf(participant.id)})`,
            color: 'var(--avatar-ink)',
          }}
          aria-hidden="true"
        >
          {initialsOf(participant.name)}
        </span>
        {participant.hasVoted && (
          <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border-2 border-table bg-primary text-primary-foreground">
            <Check className="size-3" strokeWidth={3} aria-hidden="true" />
          </span>
        )}
      </div>
      <span className="mt-1 max-w-full truncate text-[0.8125rem] font-medium">
        {participant.name}
        {isViewer && <span className="font-normal text-muted-foreground"> ({copy.seat.you})</span>}
      </span>
      <span
        className={`flex items-center gap-1 font-mono text-xs ${
          participant.connected && participant.hasVoted ? 'text-primary' : 'text-muted-foreground'
        }`}
      >
        {!participant.connected && <WifiOff className="size-3" aria-hidden="true" />}
        {statusOf(participant, copy)}
      </span>
      {tag && <span className="font-mono text-xs text-olive">{tag}</span>}
      {onMakeFacilitator && (
        <button
          type="button"
          onClick={onMakeFacilitator}
          aria-label={copy.seat.makeFacilitatorFor(participant.name)}
          className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <Crown className="size-3.5" aria-hidden="true" />
          {copy.seat.makeFacilitator}
        </button>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={copy.seat.removeFor(participant.name)}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <UserX className="size-3.5" aria-hidden="true" />
          {copy.seat.remove}
        </button>
      )}
      {revealed && vote && <span className="sr-only">{`${participant.name}: ${vote}`}</span>}
    </motion.div>
  )
}
