import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SONG_VOLUME,
  DRIFT_TOLERANCE_SECONDS,
  loadSongVolume,
  parsePlayerMessage,
  playerCommand,
  playerListeningRequest,
  saveSongVolume,
  songEmbedUrl,
  syncActionsFor,
} from './song-sync.ts'

function fakeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial }
  return {
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value
    },
  }
}

describe('songEmbedUrl', () => {
  it('uses the privacy-friendly host with the player api on and no related videos', () => {
    const url = new URL(songEmbedUrl('abc123', 'https://sprintkit.example'))
    expect(url.origin).toBe('https://www.youtube-nocookie.com')
    expect(url.pathname).toBe('/embed/abc123')
    expect(url.searchParams.get('enablejsapi')).toBe('1')
    expect(url.searchParams.get('rel')).toBe('0')
    expect(url.searchParams.get('origin')).toBe('https://sprintkit.example')
  })
})

describe('playerCommand', () => {
  it('builds the message the embedded player understands', () => {
    expect(JSON.parse(playerCommand('setVolume', [30]))).toEqual({
      event: 'command',
      func: 'setVolume',
      args: [30],
      channel: 'widget',
    })
  })

  it('asks the player to start reporting its position', () => {
    expect(JSON.parse(playerListeningRequest())).toEqual({
      event: 'listening',
      id: 'sprintkit',
      channel: 'widget',
    })
  })
})

describe('parsePlayerMessage', () => {
  it('reads the full state from the first delivery', () => {
    const raw = JSON.stringify({
      event: 'initialDelivery',
      info: { currentTime: 12.5, playerState: 1, volume: 30 },
    })
    expect(parsePlayerMessage(raw)).toEqual({ currentTime: 12.5, playerState: 1 })
  })

  it('reads only the fields that changed from a later delivery', () => {
    const raw = JSON.stringify({ event: 'infoDelivery', info: { playerState: 2 } })
    expect(parsePlayerMessage(raw)).toEqual({ playerState: 2 })
  })

  it('ignores anything else, including broken data and deliveries with nothing we use', () => {
    expect(parsePlayerMessage('not json')).toBeNull()
    expect(parsePlayerMessage(JSON.stringify({ event: 'onReady' }))).toBeNull()
    expect(
      parsePlayerMessage(JSON.stringify({ event: 'infoDelivery', info: { volume: 30 } })),
    ).toBeNull()
    expect(parsePlayerMessage(42)).toBeNull()
  })
})

describe('syncActionsFor', () => {
  const PLAYING = 1
  const PAUSED = 2

  it('does nothing when the player already matches the room', () => {
    const actions = syncActionsFor(
      { playing: true, positionMs: 10_000 },
      { playerState: PLAYING, currentTime: 10.4 },
    )
    expect(actions).toEqual([])
  })

  it('plays when the room is playing and the player is not', () => {
    const actions = syncActionsFor(
      { playing: true, positionMs: 10_000 },
      { playerState: PAUSED, currentTime: 10 },
    )
    expect(actions).toEqual([{ func: 'playVideo', args: [] }])
  })

  it('pauses when the room is paused and the player is not', () => {
    const actions = syncActionsFor(
      { playing: false, positionMs: 10_000 },
      { playerState: PLAYING, currentTime: 10 },
    )
    expect(actions).toContainEqual({ func: 'pauseVideo', args: [] })
  })

  it('jumps to the room position once the drift is too big', () => {
    const drifted = 10 + DRIFT_TOLERANCE_SECONDS + 1
    const actions = syncActionsFor(
      { playing: true, positionMs: 10_000 },
      { playerState: PLAYING, currentTime: drifted },
    )
    expect(actions).toContainEqual({ func: 'seekTo', args: [10, true] })
  })

  it('keeps a paused player on the paused position', () => {
    const actions = syncActionsFor(
      { playing: false, positionMs: 30_000 },
      { playerState: PAUSED, currentTime: 0 },
    )
    expect(actions).toEqual([{ func: 'seekTo', args: [30, true] }])
  })
})

describe('song volume', () => {
  it('starts at 30%', () => {
    expect(DEFAULT_SONG_VOLUME).toBe(30)
    expect(loadSongVolume(fakeStorage())).toBe(30)
  })

  it('remembers what the person chose', () => {
    const storage = fakeStorage()
    saveSongVolume(storage, 65)
    expect(loadSongVolume(storage)).toBe(65)
  })

  it('falls back to the default for garbage and clamps to 0-100', () => {
    expect(loadSongVolume(fakeStorage({ 'sprintkit:song-volume': 'loud' }))).toBe(30)
    expect(loadSongVolume(fakeStorage({ 'sprintkit:song-volume': '900' }))).toBe(100)
    expect(loadSongVolume(fakeStorage({ 'sprintkit:song-volume': '-5' }))).toBe(0)
  })

  it('survives a storage that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(loadSongVolume(broken)).toBe(30)
    expect(() => saveSongVolume(broken, 50)).not.toThrow()
  })
})
