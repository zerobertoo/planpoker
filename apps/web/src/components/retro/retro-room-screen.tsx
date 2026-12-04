import type { RetroRoomView } from '@sprintkit/shared'
import { ArrowRight, Columns3, FileText, Lock, LockOpen, Undo2, UserX } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { useRetroThrows } from '../../hooks/use-retro-throws.ts'
import { useThrowPlayback } from '../../hooks/use-throw-playback.ts'
import { buildRetroMarkdown } from '../../lib/retro-export.ts'
import { useRoomStore } from '../../stores/room-store.ts'
import { PageFooter, PageHeader } from '../poker/page-chrome.tsx'
import { TimerDisplay, TimerPicker } from '../poker/timer-controls.tsx'
import { Button } from '../ui/button.tsx'
import { RetroColumnView } from './retro-column.tsx'
import { RetroColumnEditor } from './retro-column-editor.tsx'
import { RetroSongCard } from './retro-song-card.tsx'
import { RetroThrowLayer } from './retro-throw-layer.tsx'
import { RetroThrowTray } from './retro-throw-tray.tsx'

type CopyState = 'idle' | 'copied' | 'failed'

export function RetroRoomScreen({ view }: { view: RetroRoomView }) {
  const copy = useCopy()
  const online = useRoomStore((state) => state.online)
  const addRetroCard = useRoomStore((state) => state.addRetroCard)
  const editRetroCard = useRoomStore((state) => state.editRetroCard)
  const deleteRetroCard = useRoomStore((state) => state.deleteRetroCard)
  const setRetroCardVisibility = useRoomStore((state) => state.setRetroCardVisibility)
  const updateRetroDraft = useRoomStore((state) => state.updateRetroDraft)
  const clearRetroDraft = useRoomStore((state) => state.clearRetroDraft)
  // Stable references: the column's debouncer and cleanup effect depend on them.
  const sendDraft = useCallback(
    (columnId: string, text: string, anonymous: boolean) =>
      void updateRetroDraft(columnId, text, anonymous),
    [updateRetroDraft],
  )
  const clearDraft = useCallback(
    (columnId: string) => void clearRetroDraft(columnId),
    [clearRetroDraft],
  )
  const setRetroStage = useRoomStore((state) => state.setRetroStage)
  const addRetroColumn = useRoomStore((state) => state.addRetroColumn)
  const renameRetroColumn = useRoomStore((state) => state.renameRetroColumn)
  const moveRetroColumn = useRoomStore((state) => state.moveRetroColumn)
  const removeRetroColumn = useRoomStore((state) => state.removeRetroColumn)
  const pickRetroCard = useRoomStore((state) => state.pickRetroCard)
  const startTimer = useRoomStore((state) => state.startTimer)
  const stopTimer = useRoomStore((state) => state.stopTimer)
  const removeParticipant = useRoomStore((state) => state.removeParticipant)
  const setLocked = useRoomStore((state) => state.setLocked)
  const setRetroSong = useRoomStore((state) => state.setRetroSong)
  const setRetroSticker = useRoomStore((state) => state.setRetroSticker)
  const setRetroThrowsEnabled = useRoomStore((state) => state.setRetroThrowsEnabled)
  const throwRetroObject = useRoomStore((state) => state.throwRetroObject)
  const { events: thrownEvents, dismiss: dismissThrow } = useRetroThrows()
  const { muted, playback, toggleMuted } = useThrowPlayback()
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const [exportState, setExportState] = useState<'idle' | 'done' | 'failed'>('idle')
  const [editingColumns, setEditingColumns] = useState(false)

  const isFacilitator = view.viewerId === view.facilitatorId
  const cardCountByColumn: Record<string, number> = {}
  for (const card of view.cards) {
    cardCountByColumn[card.column] = (cardCountByColumn[card.column] ?? 0) + 1
  }
  const connectedCount = view.participants.filter((participant) => participant.connected).length

  useEffect(() => {
    if (copyState === 'idle') return
    const timer = setTimeout(() => setCopyState('idle'), 2000)
    return () => clearTimeout(timer)
  }, [copyState])

  async function copyRoomLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  async function exportMarkdown() {
    const markdown = buildRetroMarkdown(view, {
      title: copy.export.heading,
      anonymous: copy.retro.noAuthor,
      wantToTalk: copy.retro.wantToTalk,
      song: copy.export.songHeading,
    })
    try {
      await navigator.clipboard.writeText(markdown)
      setExportState('done')
    } catch {
      setExportState('failed')
    }
  }

  return (
    <div className="flex min-h-svh flex-col">
      <PageHeader copyState={copyState} onCopyLink={() => void copyRoomLink()} />
      <main className="page-width flex-1">
        {!online && (
          <p
            role="status"
            className="mt-4 rounded-md border border-border-strong bg-surface px-4 py-2 text-[0.8125rem]"
          >
            {copy.room.offline}
          </p>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4 pt-8">
          <div>
            <p className="font-mono text-xs text-muted-foreground">
              {copy.room.atTheTable(connectedCount)}
            </p>
            <h1 className="mt-1 font-serif text-4xl leading-tight">{copy.retro.title}</h1>
          </div>
          <span
            className="inline-flex items-center gap-2 rounded-sm border border-border px-3 py-2 text-[0.8125rem] text-primary"
            aria-live="polite"
          >
            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
            {copy.retro.stage[view.stage]}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {isFacilitator && (
            <>
              <TimerPicker
                running={view.timer !== null}
                onStart={(seconds) => void startTimer(seconds)}
                onStop={() => void stopTimer()}
              />
              {view.stage === 'writing' ? (
                <Button variant="primary" onClick={() => void setRetroStage('discussing')}>
                  {copy.retro.startDiscussion}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button variant="outline" onClick={() => void setRetroStage('writing')}>
                  <Undo2 className="size-4" aria-hidden="true" />
                  {copy.retro.backToWriting}
                </Button>
              )}
              <Button
                variant="ghost"
                aria-pressed={view.locked}
                onClick={() => void setLocked(!view.locked)}
              >
                {view.locked ? (
                  <LockOpen className="size-4" aria-hidden="true" />
                ) : (
                  <Lock className="size-4" aria-hidden="true" />
                )}
                {view.locked ? copy.lock.unlock : copy.lock.lock}
              </Button>
            </>
          )}
          {!isFacilitator && view.locked && (
            <p className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <Lock className="size-3.5" aria-hidden="true" />
              {copy.lock.lockedNote}
            </p>
          )}
          {/* Last in the row, so showing it never moves the controls before it. */}
          {view.timer && <TimerDisplay timer={view.timer} />}
        </div>

        <p className="mt-3 text-[0.8125rem] text-muted-foreground">
          {view.stage === 'discussing'
            ? copy.retro.discussionHint
            : isFacilitator
              ? ''
              : copy.retro.waitingForFacilitator}
        </p>

        <RetroThrowTray
          throwsEnabled={view.throwsEnabled}
          isFacilitator={isFacilitator}
          muted={muted}
          onToggleMuted={toggleMuted}
          onToggleThrows={(enabled) => void setRetroThrowsEnabled(enabled)}
          onThrow={throwRetroObject}
        />

        {isFacilitator && view.stage === 'writing' && (
          <div className="mt-4">
            <Button
              variant="outline"
              aria-expanded={editingColumns}
              onClick={() => setEditingColumns(!editingColumns)}
            >
              <Columns3 className="size-4" aria-hidden="true" />
              {editingColumns ? copy.retro.doneEditingColumns : copy.retro.editColumns}
            </Button>
            {editingColumns && (
              <RetroColumnEditor
                columns={view.columns}
                cardCountByColumn={cardCountByColumn}
                onAdd={(title) => void addRetroColumn(title)}
                onRename={(columnId, title) => void renameRetroColumn(columnId, title)}
                onMove={(columnId, toIndex) => void moveRetroColumn(columnId, toIndex)}
                onRemove={(columnId) => void removeRetroColumn(columnId)}
              />
            )}
          </div>
        )}

        <div
          className={`grid gap-8 py-8 ${
            view.columns.length === 1 ? '' : 'min-[800px]:grid-cols-2'
          } ${view.columns.length > 2 ? 'min-[1200px]:grid-cols-3' : ''}`}
        >
          {view.columns.map((column) => (
            <RetroColumnView
              key={column.id}
              column={column}
              cards={view.cards.filter((card) => card.column === column.id)}
              drafts={view.drafts.filter((draft) => draft.column === column.id)}
              onDraftChange={sendDraft}
              onDraftClear={clearDraft}
              stage={view.stage}
              canModerate={isFacilitator}
              onAdd={(target, text, anonymous) => void addRetroCard(target, text, anonymous)}
              onEdit={(cardId, text) => void editRetroCard(cardId, text)}
              onDelete={(cardId) => void deleteRetroCard(cardId)}
              onPick={(cardId, picked) => void pickRetroCard(cardId, picked)}
              onSetVisibility={(cardId, anonymous) =>
                void setRetroCardVisibility(cardId, anonymous)
              }
              onSetSticker={(cardId, kind, on) => void setRetroSticker(cardId, kind, on)}
            />
          ))}
        </div>

        <RetroSongCard song={view.song} onSet={(song) => void setRetroSong(song)} />

        <div className="flex items-center gap-3 border-t border-border py-6">
          <Button variant="outline" onClick={() => void exportMarkdown()}>
            <FileText className="size-4" aria-hidden="true" />
            {copy.export.button}
          </Button>
          <span className="text-[0.8125rem] text-muted-foreground" aria-live="polite">
            {exportState === 'done'
              ? copy.export.done
              : exportState === 'failed'
                ? copy.export.failed
                : ''}
          </span>
        </div>

        <section aria-labelledby="retro-people" className="border-t border-border py-6">
          <h2 id="retro-people" className="font-mono text-xs text-muted-foreground">
            {copy.retro.people}
          </h2>
          <ul className="m-0 mt-3 flex flex-wrap gap-2 p-0">
            {view.participants.map((participant) => (
              <li
                key={participant.id}
                className="flex list-none items-center gap-1 rounded-sm border border-border px-3 py-1 text-[0.8125rem]"
              >
                <span className={participant.connected ? '' : 'text-muted-foreground'}>
                  {participant.name}
                  {participant.id === view.viewerId && ` (${copy.seat.you})`}
                  {participant.id === view.facilitatorId && ` · ${copy.seat.facilitator}`}
                </span>
                {isFacilitator && participant.id !== view.viewerId && (
                  <button
                    type="button"
                    onClick={() => void removeParticipant(participant.id)}
                    aria-label={copy.seat.removeFor(participant.name)}
                    title={copy.seat.removeFor(participant.name)}
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <UserX className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </main>
      <PageFooter backToHome />
      <RetroThrowLayer events={thrownEvents} playback={playback} onDone={dismissThrow} />
    </div>
  )
}
