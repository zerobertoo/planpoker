export const ALLOWED_SONG_HOSTS = [
  'youtube.com',
  'youtu.be',
  'music.youtube.com',
  'open.spotify.com',
] as const

export const MAX_SONG_URL_LENGTH = 300
export const MAX_SONG_TEXT_LENGTH = 80

export interface RetroSong {
  url: string
  host: string
  title: string | null
  artist: string | null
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
