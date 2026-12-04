import type { BaseParticipantView } from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import { presenceChanges } from './presence-changes.ts'

function person(id: string, connected = true): BaseParticipantView {
  return { id, name: id.toUpperCase(), connected, joinedAt: 1, avatarSeed: id }
}

describe('presenceChanges', () => {
  it('reports nothing on the first view, so entering a room is not announced as a crowd', () => {
    expect(presenceChanges(null, [person('a'), person('b')], 'a')).toEqual([])
  })

  it('reports someone who appears as joined', () => {
    expect(presenceChanges([person('a')], [person('a'), person('b')], 'a')).toEqual([
      { id: 'b', name: 'B', kind: 'joined' },
    ])
  })

  it('reports a returning person as joined and a dropped one as left', () => {
    expect(
      presenceChanges([person('a'), person('b', false)], [person('a'), person('b')], 'a'),
    ).toEqual([{ id: 'b', name: 'B', kind: 'joined' }])
    expect(
      presenceChanges([person('a'), person('b')], [person('a'), person('b', false)], 'a'),
    ).toEqual([{ id: 'b', name: 'B', kind: 'left' }])
  })

  it('reports a removed person as left', () => {
    expect(presenceChanges([person('a'), person('b')], [person('a')], 'a')).toEqual([
      { id: 'b', name: 'B', kind: 'left' },
    ])
  })

  it('never reports the viewer', () => {
    expect(presenceChanges([person('a', false)], [person('a')], 'a')).toEqual([])
  })

  it('ignores a newcomer who is already disconnected', () => {
    expect(presenceChanges([person('a')], [person('a'), person('b', false)], 'a')).toEqual([])
  })
})
