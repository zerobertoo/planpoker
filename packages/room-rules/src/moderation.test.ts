import { describe, expect, it } from 'vitest'
import { addParticipant, buildRoom, expectOk } from './room-fixtures.ts'
import { castVote, joinRoom, removeParticipant, setRoomLocked } from './room-rules.ts'
import { toRoomView } from './room-view.ts'

function roomWithTwoGuests() {
  return addParticipant(addParticipant(buildRoom(), 'Bia', 'p2', 1100), 'Caio', 'p3', 1200)
}

describe('setRoomLocked', () => {
  it('lets only the facilitator lock the room', () => {
    const room = roomWithTwoGuests()
    expect(setRoomLocked(room, 'p2', true)).toEqual({ ok: false, error: 'FORBIDDEN' })
    expect(expectOk(setRoomLocked(room, 'p1', true)).locked).toBe(true)
  })

  it('refuses newcomers while locked and accepts them again after unlocking', () => {
    const locked = expectOk(setRoomLocked(buildRoom(), 'p1', true))
    const attempt = { name: 'Dani', participantId: 'p9', newToken: 't-p9', now: 2000 }

    expect(joinRoom(locked, attempt)).toEqual({ ok: false, error: 'ROOM_LOCKED' })

    const unlocked = expectOk(setRoomLocked(locked, 'p1', false))
    expect(joinRoom(unlocked, attempt).ok).toBe(true)
  })

  it('keeps the place of someone who is already in and comes back with their token', () => {
    const room = roomWithTwoGuests()
    const locked = expectOk(setRoomLocked(room, 'p1', true))
    const returning = joinRoom(locked, {
      name: 'Bia',
      token: 't-p2',
      participantId: 'p9',
      newToken: 't-p9',
      now: 3000,
    })

    expect(returning.ok && returning.value.participantId).toBe('p2')
  })
})

describe('removeParticipant', () => {
  it('lets only the facilitator remove someone', () => {
    const room = roomWithTwoGuests()
    expect(removeParticipant(room, 'p2', 'p3')).toEqual({ ok: false, error: 'FORBIDDEN' })
  })

  it('does not let the facilitator remove themselves or someone unknown', () => {
    const room = roomWithTwoGuests()
    expect(removeParticipant(room, 'p1', 'p1')).toEqual({ ok: false, error: 'INVALID_PAYLOAD' })
    expect(removeParticipant(room, 'p1', 'nobody')).toEqual({ ok: false, error: 'INVALID_PAYLOAD' })
  })

  it('removes the person and their vote, so the round no longer counts it', () => {
    const voted = expectOk(castVote(roomWithTwoGuests(), 'p2', '5'))
    const removed = expectOk(removeParticipant(voted, 'p1', 'p2'))

    expect(removed.participants.p2).toBeUndefined()
    expect(removed.votes.p2).toBeUndefined()
    expect(toRoomView(removed, 'p1', 5000).participants.map(({ id }) => id)).toEqual(['p1', 'p3'])
  })

  it('refuses the removed token, even when the room is not locked', () => {
    const removed = expectOk(removeParticipant(roomWithTwoGuests(), 'p1', 'p2'))
    const comeBack = joinRoom(removed, {
      name: 'Bia',
      token: 't-p2',
      participantId: 'p9',
      newToken: 't-p9',
      now: 6000,
    })

    expect(comeBack).toEqual({ ok: false, error: 'BANNED' })
  })

  it('never puts the banned tokens in what a client receives', () => {
    const removed = expectOk(removeParticipant(roomWithTwoGuests(), 'p1', 'p2'))
    expect(JSON.stringify(toRoomView(removed, 'p3', 7000))).not.toContain('t-p2')
  })
})
