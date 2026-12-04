import { describe, expect, it } from 'vitest'
import { avatarDataUriOf } from './avatar.ts'

describe('avatarDataUriOf', () => {
  it('gives the same face for the same seed', () => {
    expect(avatarDataUriOf('seed-one')).toBe(avatarDataUriOf('seed-one'))
  })

  it('gives different faces for different seeds', () => {
    expect(avatarDataUriOf('seed-one')).not.toBe(avatarDataUriOf('seed-two'))
  })

  it('is an inline image, so no request leaves the browser', () => {
    expect(avatarDataUriOf('seed-one').startsWith('data:image/svg+xml')).toBe(true)
  })
})
