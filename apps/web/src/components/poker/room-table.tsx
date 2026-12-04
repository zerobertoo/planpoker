import type { PokerRoomView } from '@sprintkit/shared'
import { Eye, Lock, LockOpen, RotateCcw, Users } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCopy } from '../../hooks/use-copy.ts'
import { useNarrowScreen } from '../../hooks/use-narrow-screen.ts'
import type { ExtremeCards } from '../../lib/round.ts'
import { Button } from '../ui/button.tsx'
import { type ExtremeKind, Seat } from './seat.tsx'
import { TimerDisplay, TimerPicker } from './timer-controls.tsx'

const MAX_SEATS_AROUND_TABLE = 8

interface RoomTableProps {
  view: PokerRoomView
  revealed: boolean
  countdown: number | null
  consensus: boolean
  extremes: ExtremeCards | null
  onReveal: () => void
  onReset: () => void
  onStartTimer: (seconds: number) => void
  onStopTimer: () => void
  onTransferFacilitator: (participantId: string) => void
  onRemoveParticipant: (participantId: string) => void
  onSetLocked: (locked: boolean) => void
}

function extremeKindOf(vote: string | undefined, extremes: ExtremeCards | null): ExtremeKind {
  if (!vote || !extremes) return null
  if (vote === extremes.lowest) return 'lowest'
  if (vote === extremes.highest) return 'highest'
  return null
}

function TableCenter({
  view,
  revealed,
  countdown,
  consensus,
  onReveal,
  onReset,
  onStartTimer,
  onStopTimer,
  onSetLocked,
}: Omit<RoomTableProps, 'extremes' | 'onTransferFacilitator' | 'onRemoveParticipant'>) {
  const copy = useCopy()
  const reduced = useReducedMotion()
  const isFacilitator = view.viewerId === view.facilitatorId
  const connectedCount = view.participants.filter((participant) => participant.connected).length
  const votedCount = view.participants.filter(
    (participant) => participant.connected && participant.hasVoted,
  ).length
  const nobodyVoted = view.participants.every((participant) => !participant.hasVoted)

  if (countdown !== null) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={countdown}
          className="font-serif text-7xl leading-none text-primary"
          initial={{ opacity: 0, scale: reduced ? 1 : 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: reduced ? 1 : 1.15 }}
          transition={{ duration: 0.15 }}
          role="status"
        >
          {countdown}
        </motion.div>
      </AnimatePresence>
    )
  }

  return (
    <div className="z-10 flex flex-col items-center text-center">
      <h2 className="font-serif text-2xl leading-tight">
        {revealed ? (
          consensus ? (
            <span className="text-primary">{copy.room.consensus}</span>
          ) : (
            copy.room.divergence
          )
        ) : (
          copy.room.tableTitleVoting
        )}
      </h2>
      <p
        className="mt-2 flex items-center justify-center gap-2 font-mono text-xs text-muted-foreground"
        aria-live="polite"
      >
        <Users className="size-3.5" aria-hidden="true" />
        {copy.room.votedCount(votedCount, connectedCount)}
      </p>
      {view.timer && (
        <div className="mt-3">
          <TimerDisplay timer={view.timer} />
        </div>
      )}
      {isFacilitator && view.phase === 'voting' && (
        <div className="mt-3">
          <TimerPicker running={view.timer !== null} onStart={onStartTimer} onStop={onStopTimer} />
        </div>
      )}
      <div className="mt-4">
        {isFacilitator ? (
          view.phase === 'revealed' ? (
            <Button variant="primary" onClick={onReset}>
              <RotateCcw className="size-4" aria-hidden="true" />
              {copy.room.newRound}
            </Button>
          ) : (
            <Button variant="primary" onClick={onReveal} disabled={nobodyVoted}>
              <Eye className="size-4" aria-hidden="true" />
              {nobodyVoted ? copy.room.waitingForVotes : copy.room.reveal}
            </Button>
          )
        ) : (
          <p className="text-[0.8125rem] text-muted-foreground">
            {copy.room.waitingForFacilitator}
          </p>
        )}
      </div>
      {isFacilitator ? (
        <button
          type="button"
          onClick={() => onSetLocked(!view.locked)}
          aria-pressed={view.locked}
          className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-[0.8125rem] text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          {view.locked ? (
            <LockOpen className="size-4" aria-hidden="true" />
          ) : (
            <Lock className="size-4" aria-hidden="true" />
          )}
          {view.locked ? copy.lock.unlock : copy.lock.lock}
        </button>
      ) : (
        view.locked && (
          <p className="mt-3 flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <Lock className="size-3.5" aria-hidden="true" />
            {copy.lock.lockedNote}
          </p>
        )
      )}
    </div>
  )
}

export function RoomTable({
  view,
  revealed,
  countdown,
  consensus,
  extremes,
  onReveal,
  onReset,
  onStartTimer,
  onStopTimer,
  onTransferFacilitator,
  onRemoveParticipant,
  onSetLocked,
}: RoomTableProps) {
  const narrow = useNarrowScreen()
  const votes = view.phase === 'revealed' ? view.votes : {}
  const viewerFirst = [
    ...view.participants.filter((participant) => participant.id === view.viewerId),
    ...view.participants.filter((participant) => participant.id !== view.viewerId),
  ]
  const extremesVisible = revealed && !consensus ? extremes : null
  const center = (
    <TableCenter
      view={view}
      revealed={revealed}
      countdown={countdown}
      consensus={consensus}
      onReveal={onReveal}
      onReset={onReset}
      onStartTimer={onStartTimer}
      onStopTimer={onStopTimer}
      onSetLocked={onSetLocked}
    />
  )

  const renderSeat = (participant: (typeof viewerFirst)[number], index: number) => (
    <Seat
      participant={participant}
      index={index}
      isViewer={participant.id === view.viewerId}
      isFacilitator={participant.id === view.facilitatorId}
      vote={votes[participant.id]}
      revealed={revealed}
      extreme={extremeKindOf(votes[participant.id], extremesVisible)}
      onMakeFacilitator={
        view.viewerId === view.facilitatorId &&
        participant.id !== view.viewerId &&
        participant.connected
          ? () => onTransferFacilitator(participant.id)
          : undefined
      }
      onRemove={
        view.viewerId === view.facilitatorId && participant.id !== view.viewerId
          ? () => onRemoveParticipant(participant.id)
          : undefined
      }
    />
  )

  const ringClasses = consensus && revealed ? 'outline-primary' : 'outline-table-ring'

  if (narrow || viewerFirst.length > MAX_SEATS_AROUND_TABLE) {
    return (
      <div
        className={`table-surface relative rounded-[2rem] border-8 border-background px-4 py-8 outline outline-1 ${ringClasses}`}
      >
        <div className="relative z-10 flex justify-center pb-8">{center}</div>
        <ul className="relative z-10 m-0 grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] justify-items-center gap-x-2 gap-y-6 p-0">
          {viewerFirst.map((participant, index) => (
            <li key={participant.id} className="list-none">
              {renderSeat(participant, index)}
            </li>
          ))}
        </ul>
      </div>
    )
  }

  const total = viewerFirst.length
  return (
    <div className="relative mx-auto h-[32.5rem] w-full max-w-[44rem]">
      <div
        className={`table-surface absolute inset-x-[20%] inset-y-[24%] flex items-center justify-center rounded-[125px] border-8 border-background outline outline-1 ${ringClasses}`}
      >
        {center}
      </div>
      <ul className="m-0 p-0">
        {viewerFirst.map((participant, index) => {
          const angle = Math.PI / 2 + (index * 2 * Math.PI) / total
          const left = 50 + 41 * Math.cos(angle)
          const top = 50 + 37 * Math.sin(angle)
          return (
            <li
              key={participant.id}
              className="absolute z-20 list-none -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${left}%`, top: `${top}%` }}
            >
              {renderSeat(participant, index)}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
