export const ALLOWED_SONG_HOSTS = [
  'youtube.com',
  'youtu.be',
  'music.youtube.com',
  'open.spotify.com',
] as const

export const MAX_SONG_URL_LENGTH = 300
export const MAX_SONG_TEXT_LENGTH = 80

export const MAX_SONG_POSITION_MS = 12 * 60 * 60 * 1000

export interface RetroSong {
  url: string
  host: string
  title: string | null
  artist: string | null
  // Only YouTube links can be played inside the page; the rest stay as an external link.
  videoId: string | null
  playing: boolean
  // Where the song is right now, already advanced by the server clock when playing.
  positionMs: number
}

const YOUTUBE_VIDEO_ID = /^[\w-]{1,32}$/

/** Extracts the video id of an already validated YouTube link, or null for anything else. */
export function youtubeVideoIdOf(url: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  const host = parsed.hostname.replace(/^www\./, '')
  const candidate =
    host === 'youtu.be'
      ? parsed.pathname.slice(1)
      : host === 'youtube.com' || host === 'music.youtube.com'
        ? parsed.pathname === '/watch'
          ? parsed.searchParams.get('v')
          : null
        : null
  return candidate && YOUTUBE_VIDEO_ID.test(candidate) ? candidate : null
}

export type SongUrlResult = { ok: true; url: string; host: string } | { ok: false }

/**
 * Accepts only https links from a short list of music sites. The query string and fragment are
 * dropped: they carry tracking and session data, and the link opens in a new tab, never embedded.
 */
export function parseSongUrl(raw: string): SongUrlResult {
  if (raw.length > MAX_SONG_URL_LENGTH) return { ok: false }
  let parsed: URL
  try {
    parsed = new URL(raw.trim())
  } catch {
    return { ok: false }
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) {
    return { ok: false }
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
  if (!(ALLOWED_SONG_HOSTS as readonly string[]).includes(host)) return { ok: false }
  // YouTube watch links keep the video in the query string, so only that one parameter survives.
  const video = parsed.pathname === '/watch' ? parsed.searchParams.get('v') : null
  const base = `https://${host}${parsed.pathname}`
  if (video !== null) {
    if (!/^[\w-]{1,32}$/.test(video)) return { ok: false }
    return { ok: true, host, url: `${base}?v=${video}` }
  }
  return { ok: true, host, url: base }
}
