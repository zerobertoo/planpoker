import { describe, expect, it } from 'vitest'
import { parseSongUrl } from './song.ts'

describe('parseSongUrl', () => {
  it('accepts the allowed hosts and drops tracking parameters', () => {
    expect(parseSongUrl('https://open.spotify.com/track/abc?si=tracking#x')).toEqual({
      ok: true,
      host: 'open.spotify.com',
      url: 'https://open.spotify.com/track/abc',
    })
    expect(parseSongUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=x&t=3')).toEqual({
      ok: true,
      host: 'youtube.com',
      url: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
    })
    expect(parseSongUrl('https://youtu.be/dQw4w9WgXcQ?si=abc').ok).toBe(true)
  })

  it('rejects other schemes, hosts, credentials and lookalike domains', () => {
    for (const link of [
      'http://youtube.com/watch?v=abc',
      'javascript:alert(1)',
      'https://evil.com/watch?v=abc',
      'https://youtube.com.evil.com/watch?v=abc',
      'https://user:pass@youtube.com/watch?v=abc',
      'https://youtube.com:8443/watch?v=abc',
      'https://youtube.com/watch?v=<script>',
      'not a link',
    ]) {
      expect(parseSongUrl(link).ok, link).toBe(false)
    }
  })
})
