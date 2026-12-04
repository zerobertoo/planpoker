import type { RetroSong } from '@sprintkit/shared'
import { MAX_SONG_TEXT_LENGTH, MAX_SONG_URL_LENGTH, parseSongUrl } from '@sprintkit/shared'
import { ExternalLink, Music } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { Button } from '../ui/button.tsx'
import { NameField } from '../ui/name-field.tsx'
import { RetroSongPlayer } from './retro-song-player.tsx'

interface RetroSongCardProps {
  song: RetroSong | null
  isFacilitator: boolean
  onSet: (song: { url: string | null; title?: string; artist?: string }) => void
  onPlayback: (playing: boolean, positionMs: number) => void
}

export function RetroSongCard({ song, isFacilitator, onSet, onPlayback }: RetroSongCardProps) {
  const copy = useCopy()
  const [editing, setEditing] = useState(false)
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!parseSongUrl(url).ok) {
      setError(copy.song.invalidLink)
      return
    }
    onSet({ url, title: title.trim() || undefined, artist: artist.trim() || undefined })
    setEditing(false)
    setError(null)
    setUrl('')
    setTitle('')
    setArtist('')
  }

  return (
    <section aria-labelledby="retro-song" className="border-t border-border py-6">
      <h2
        id="retro-song"
        className="flex items-center gap-2 font-mono text-xs text-muted-foreground"
      >
        <Music className="size-3.5" aria-hidden="true" />
        {copy.song.title}
      </h2>
      {song && !editing && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{song.title ?? copy.song.from(song.host)}</p>
            {(song.artist || song.title) && (
              <p className="text-[0.8125rem] text-muted-foreground">
                {[song.artist, copy.song.from(song.host)].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          <a
            href={song.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border-strong px-4 text-[0.875rem]"
          >
            {copy.song.open}
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </div>
      )}
      {song?.videoId && !editing && (
        <RetroSongPlayer
          song={{ ...song, videoId: song.videoId }}
          isFacilitator={isFacilitator}
          onPlayback={onPlayback}
        />
      )}
      {!editing && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setEditing(true)}>
            {song ? copy.song.replace : copy.song.add}
          </Button>
          {song && (
            <Button variant="ghost" onClick={() => onSet({ url: null })}>
              {copy.song.clear}
            </Button>
          )}
        </div>
      )}
      {editing && (
        <form onSubmit={handleSubmit} noValidate className="mt-3 flex max-w-[28rem] flex-col gap-4">
          <NameField
            label={copy.song.linkLabel}
            value={url}
            onChange={setUrl}
            placeholder="https://open.spotify.com/track/…"
            error={error}
            autoComplete="off"
            maxLength={MAX_SONG_URL_LENGTH}
          />
          <p className="text-[0.8125rem] text-muted-foreground">{copy.song.hosts}</p>
          <NameField
            label={copy.song.titleLabel}
            value={title}
            onChange={setTitle}
            autoComplete="off"
            maxLength={MAX_SONG_TEXT_LENGTH}
          />
          <NameField
            label={copy.song.artistLabel}
            value={artist}
            onChange={setArtist}
            autoComplete="off"
            maxLength={MAX_SONG_TEXT_LENGTH}
          />
          <div className="flex gap-2">
            <Button type="submit" variant="primary">
              {copy.song.save}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              {copy.retro.cancel}
            </Button>
          </div>
        </form>
      )}
    </section>
  )
}
