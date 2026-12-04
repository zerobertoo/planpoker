import { describe, expect, it } from 'vitest'
import {
  createRetroRoom,
  cursorsActive,
  mayRelayLiveDrag,
  setRetroArrangeMode,
  setRetroCursorsEnabled,
  setRetroStage,
} from './retro-rules.ts'
import { addParticipant, expectOk } from './room-fixtures.ts'
import { toRoomView } from './room-view.ts'
import type { RetroRoom } from './types.ts'

function buildRetro(): RetroRoom {
  const room = createRetroRoom({
    roomId: 'retro-1',
    facilitatorName: 'Ana',
    facilitatorId: 'p1',
    facilitatorToken: 't1',
    columns: [{ id: 'good', title: 'Went well' }],
    now: 1000,
  })
  return addParticipant(room, 'Bia', 'p2', 1100) as RetroRoom
}

function discussing(room: RetroRoom): RetroRoom {
  return expectOk(setRetroStage(room, 'p1', 'discussing')) as RetroRoom
}

describe('cursors in a retro room', () => {
  it('start enabled but are only active while discussing', () => {
    const room = buildRetro()
    expect(room.cursorsEnabled).toBe(true)
    expect(cursorsActive(room)).toBe(false)
    expect(cursorsActive(discussing(room))).toBe(true)
  })

  it('can be switched off by the facilitator only', () => {
    const room = discussing(buildRetro())
    expect(setRetroCursorsEnabled(room, 'p2', false)).toEqual({ ok: false, error: 'FORBIDDEN' })
    const off = expectOk(setRetroCursorsEnabled(room, 'p1', false)) as RetroRoom
    expect(cursorsActive(off)).toBe(false)
  })

  it('are forced off when everyone may arrange, and refuse to come back on in that mode', () => {
    const room = discussing(buildRetro())
    const everyone = expectOk(setRetroArrangeMode(room, 'p1', 'everyone')) as RetroRoom
    expect(everyone.cursorsEnabled).toBe(false)
    expect(cursorsActive(everyone)).toBe(false)
    expect(setRetroCursorsEnabled(everyone, 'p1', true)).toEqual({
      ok: false,
      error: 'INVALID_PAYLOAD',
    })
  })

  it('are shown in the view so the switch reflects the room', () => {
    const view = toRoomView(buildRetro(), 'p2', 2000)
    expect(view.kind === 'retro' && view.cursorsEnabled).toBe(true)
  })
})

describe('mayRelayLiveDrag', () => {
  it('lets the facilitator drag and refuses everyone else by default', () => {
    const room = buildRetro()
    expect(mayRelayLiveDrag(room, 'p1')).toBe(true)
    expect(mayRelayLiveDrag(room, 'p2')).toBe(false)
  })

  it('lets everyone drag once the facilitator allows it, but never a stranger', () => {
    const room = expectOk(setRetroArrangeMode(buildRetro(), 'p1', 'everyone')) as RetroRoom
    expect(mayRelayLiveDrag(room, 'p2')).toBe(true)
    expect(mayRelayLiveDrag(room, 'stranger')).toBe(false)
  })
})
