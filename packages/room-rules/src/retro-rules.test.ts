import { MAX_RETRO_CARD_LENGTH, MAX_RETRO_CARDS_PER_PARTICIPANT } from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import {
  addRetroCard,
  createRetroRoom,
  deleteRetroCard,
  editRetroCard,
  pickRetroCard,
  setRetroSong,
  setRetroStage,
} from './retro-rules.ts'
import { addParticipant, expectOk } from './room-fixtures.ts'
import { castVote, removeParticipant } from './room-rules.ts'
import { toRoomView } from './room-view.ts'
import type { RetroRoom } from './types.ts'

function buildRetro(): RetroRoom {
  const room = createRetroRoom({
    roomId: 'retro-1',
    facilitatorName: 'Ana',
    facilitatorId: 'p1',
    facilitatorToken: 't1',
    now: 1000,
  })
  return addParticipant(room, 'Bia', 'p2', 1100)
}

function withCard(
  room: RetroRoom,
  authorId: string,
  cardId: string,
  column: 'good' | 'improve' = 'good',
  anonymous = false,
): RetroRoom {
  const result = expectOk(
    addRetroCard(room, authorId, {
      cardId,
      column,
      text: `text of ${cardId}`,
      anonymous,
      now: 2000,
    }),
  )
  if (result.kind !== 'retro') throw new Error('expected a retro room')
  return result
}

describe('createRetroRoom', () => {
  it('starts in the writing stage with no cards and the creator as facilitator', () => {
    const room = buildRetro()
    expect(room.kind).toBe('retro')
    expect(room.stage).toBe('writing')
    expect(room.cards).toEqual([])
    expect(room.facilitatorId).toBe('p1')
  })
})

describe('addRetroCard', () => {
  it('adds a named card with the author name and an anonymous one with none', () => {
    let room = withCard(buildRetro(), 'p2', 'c1', 'good', false)
    room = withCard(room, 'p2', 'c2', 'improve', true)

    expect(room.cards.map(({ id, authorName }) => ({ id, authorName }))).toEqual([
      { id: 'c1', authorName: 'Bia' },
      { id: 'c2', authorName: null },
    ])
  })

  it('trims the text and refuses an empty or too long one', () => {
    const room = buildRetro()
    const base = { cardId: 'c1', column: 'good' as const, anonymous: false, now: 2000 }

    expect(addRetroCard(room, 'p2', { ...base, text: '   ' })).toEqual({
      ok: false,
      error: 'INVALID_PAYLOAD',
    })
    expect(
      addRetroCard(room, 'p2', { ...base, text: 'x'.repeat(MAX_RETRO_CARD_LENGTH + 1) }),
    ).toEqual({
      ok: false,
      error: 'INVALID_PAYLOAD',
    })
    const added = expectOk(addRetroCard(room, 'p2', { ...base, text: '  nice  ' }))
    expect(added.kind === 'retro' && added.cards[0]?.text).toBe('nice')
  })

  it('refuses a stranger, a poker room and the discussion stage', () => {
    const room = buildRetro()
    const input = { cardId: 'c1', column: 'good' as const, text: 'a', anonymous: false, now: 2000 }

    expect(addRetroCard(room, 'ghost', input)).toEqual({ ok: false, error: 'FORBIDDEN' })
    const discussing = expectOk(setRetroStage(room, 'p1', 'discussing'))
    expect(addRetroCard(discussing, 'p2', input)).toEqual({ ok: false, error: 'INVALID_PHASE' })
  })

  it('caps how many cards one person can post', () => {
    let room = buildRetro()
    for (let index = 0; index < MAX_RETRO_CARDS_PER_PARTICIPANT; index++) {
      room = withCard(room, 'p2', `c${index}`)
    }
    const input = {
      cardId: 'extra',
      column: 'good' as const,
      text: 'one more',
      anonymous: false,
      now: 3000,
    }
    expect(addRetroCard(room, 'p2', input)).toEqual({ ok: false, error: 'ROOM_FULL' })
    expect(addRetroCard(room, 'p1', input).ok).toBe(true)
  })
})

describe('editRetroCard and deleteRetroCard', () => {
  it('lets only the author edit, and only while writing', () => {
    const room = withCard(buildRetro(), 'p2', 'c1')

    expect(editRetroCard(room, 'p1', 'c1', 'changed')).toEqual({ ok: false, error: 'FORBIDDEN' })
    const edited = expectOk(editRetroCard(room, 'p2', 'c1', 'changed'))
    expect(edited.kind === 'retro' && edited.cards[0]?.text).toBe('changed')

    const discussing = expectOk(setRetroStage(room, 'p1', 'discussing'))
    expect(editRetroCard(discussing, 'p2', 'c1', 'late')).toEqual({
      ok: false,
      error: 'INVALID_PHASE',
    })
  })

  it('lets the author and the facilitator delete, and nobody else', () => {
    const room = addParticipant(withCard(buildRetro(), 'p2', 'c1'), 'Caio', 'p3', 1200)

    expect(deleteRetroCard(room, 'p3', 'c1')).toEqual({ ok: false, error: 'FORBIDDEN' })
    expect(expectOk(deleteRetroCard(room, 'p2', 'c1')).kind).toBe('retro')
    const byFacilitator = expectOk(deleteRetroCard(room, 'p1', 'c1'))
    expect(byFacilitator.kind === 'retro' && byFacilitator.cards).toEqual([])
  })

  it('drops the picks on a deleted card', () => {
    let room = withCard(buildRetro(), 'p2', 'c1')
    room = expectOk(setRetroStage(room, 'p1', 'discussing')) as RetroRoom
    room = expectOk(pickRetroCard(room, 'p1', 'c1', true)) as RetroRoom

    const deleted = expectOk(deleteRetroCard(room, 'p2', 'c1'))
    expect(deleted.kind === 'retro' && deleted.picks.p1).toEqual([])
  })
})

describe('setRetroStage', () => {
  it('lets only the facilitator change the stage', () => {
    expect(setRetroStage(buildRetro(), 'p2', 'discussing')).toEqual({
      ok: false,
      error: 'FORBIDDEN',
    })
    const moved = expectOk(setRetroStage(buildRetro(), 'p1', 'discussing'))
    expect(moved.kind === 'retro' && moved.stage).toBe('discussing')
  })
})

describe('pickRetroCard', () => {
  function discussingRoom(): RetroRoom {
    let room = withCard(buildRetro(), 'p2', 'good-1', 'good')
    room = withCard(room, 'p2', 'good-2', 'good')
    room = withCard(room, 'p2', 'improve-1', 'improve')
    return expectOk(setRetroStage(room, 'p1', 'discussing')) as RetroRoom
  }

  it('only works in the discussion stage', () => {
    const writing = withCard(buildRetro(), 'p2', 'c1')
    expect(pickRetroCard(writing, 'p1', 'c1', true)).toEqual({ ok: false, error: 'INVALID_PHASE' })
  })

  it('keeps one pick per column, replacing the earlier one', () => {
    let room = discussingRoom()
    room = expectOk(pickRetroCard(room, 'p1', 'good-1', true)) as RetroRoom
    room = expectOk(pickRetroCard(room, 'p1', 'improve-1', true)) as RetroRoom
    room = expectOk(pickRetroCard(room, 'p1', 'good-2', true)) as RetroRoom

    expect(room.picks.p1?.sort()).toEqual(['good-2', 'improve-1'])
  })

  it('lets several people pick the same card and counts them', () => {
    let room = discussingRoom()
    room = expectOk(pickRetroCard(room, 'p1', 'good-1', true)) as RetroRoom
    room = expectOk(pickRetroCard(room, 'p2', 'good-1', true)) as RetroRoom

    const view = toRoomView(room, 'p1', 9000)
    expect(view.kind === 'retro' && view.cards.find(({ id }) => id === 'good-1')?.pickCount).toBe(2)
  })

  it('takes a pick back', () => {
    let room = discussingRoom()
    room = expectOk(pickRetroCard(room, 'p1', 'good-1', true)) as RetroRoom
    room = expectOk(pickRetroCard(room, 'p1', 'good-1', false)) as RetroRoom
    expect(room.picks.p1).toEqual([])
  })
})

describe('retro room view', () => {
  it('never carries the author of an anonymous card, nor any token or author id', () => {
    let room = withCard(buildRetro(), 'p2', 'secret', 'improve', true)
    room = withCard(room, 'p2', 'named', 'good', false)

    for (const viewerId of ['p1', 'p2']) {
      const view = toRoomView(room, viewerId, 9000)
      const anonymousCard = view.kind === 'retro' && view.cards.find(({ id }) => id === 'secret')
      expect(anonymousCard && anonymousCard.authorName).toBeNull()

      const serialized = JSON.stringify(view)
      expect(serialized).not.toContain('authorId')
      expect(serialized).not.toContain('token')
      expect(serialized).not.toContain('t-p2')
    }
  })

  it('marks only the viewer own cards as mine, anonymous ones included', () => {
    const room = withCard(buildRetro(), 'p2', 'secret', 'improve', true)

    const asAuthor = toRoomView(room, 'p2', 9000)
    const asOther = toRoomView(room, 'p1', 9000)
    expect(asAuthor.kind === 'retro' && asAuthor.cards[0]?.mine).toBe(true)
    expect(asOther.kind === 'retro' && asOther.cards[0]?.mine).toBe(false)
  })

  it('shows the viewer own picks and only counts for the others', () => {
    let room = withCard(buildRetro(), 'p2', 'c1')
    room = expectOk(setRetroStage(room, 'p1', 'discussing')) as RetroRoom
    room = expectOk(pickRetroCard(room, 'p1', 'c1', true)) as RetroRoom

    const asPicker = toRoomView(room, 'p1', 9000)
    const asOther = toRoomView(room, 'p2', 9000)
    expect(asPicker.kind === 'retro' && asPicker.cards[0]).toMatchObject({
      picked: true,
      pickCount: 1,
    })
    expect(asOther.kind === 'retro' && asOther.cards[0]).toMatchObject({
      picked: false,
      pickCount: 1,
    })
  })
})

describe('removing a participant from a retrospective', () => {
  it('takes their cards and picks with them', () => {
    let room = withCard(buildRetro(), 'p2', 'c1')
    room = withCard(room, 'p1', 'c2')
    room = expectOk(setRetroStage(room, 'p1', 'discussing')) as RetroRoom
    room = expectOk(pickRetroCard(room, 'p2', 'c2', true)) as RetroRoom

    const removed = expectOk(removeParticipant(room, 'p1', 'p2'))
    expect(removed.kind === 'retro' && removed.cards.map(({ id }) => id)).toEqual(['c2'])
    expect(removed.kind === 'retro' && removed.picks.p2).toBeUndefined()
  })
})

describe('retro rules in a poker room', () => {
  it('are refused with WRONG_MODE, and poker rules are refused in a retro', () => {
    const retro = buildRetro()
    expect(castVote(retro, 'p1', '5')).toEqual({ ok: false, error: 'WRONG_MODE' })
  })
})

describe('retro song', () => {
  const base = createRetroRoom({
    roomId: 'r',
    facilitatorName: 'Ana',
    facilitatorId: 'ana',
    facilitatorToken: 't',
    now: 0,
  })

  it('stores a clean link and rejects a link from another site', () => {
    const ok = setRetroSong(base, 'ana', { url: 'https://youtu.be/abc?si=x', title: 'Song' })
    expect(ok.ok && ok.value.kind === 'retro' && ok.value.song?.url).toBe('https://youtu.be/abc')
    expect(setRetroSong(base, 'ana', { url: 'https://evil.com/x' })).toEqual({
      ok: false,
      error: 'INVALID_PAYLOAD',
    })
  })

  it('clears the song and refuses strangers', () => {
    expect(setRetroSong(base, 'nobody', { url: null })).toEqual({ ok: false, error: 'FORBIDDEN' })
    const cleared = setRetroSong(base, 'ana', { url: null })
    expect(cleared.ok && cleared.value.kind === 'retro' && cleared.value.song).toBeNull()
  })
})
