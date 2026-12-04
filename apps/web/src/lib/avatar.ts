import { thumbs } from '@dicebear/collection'
import { createAvatar } from '@dicebear/core'

const BACKGROUND_COLORS = ['a3d9c0', 'f6c6ab', 'd3cdf0', 'ced299', 'b4d4e7', 'f5cbcd']

const cache = new Map<string, string>()

/**
 * Draws the avatar locally, so a person's seed never leaves the browser to be fetched as an image.
 *
 * @param seed - the participant's avatar seed; the same seed always gives the same face
 * @returns a `data:` URI ready to be used as an image source
 */
export function avatarDataUriOf(seed: string): string {
  const cached = cache.get(seed)
  if (cached) return cached
  const uri = createAvatar(thumbs, {
    seed,
    backgroundColor: BACKGROUND_COLORS,
    radius: 50,
  }).toDataUri()
  cache.set(seed, uri)
  return uri
}
