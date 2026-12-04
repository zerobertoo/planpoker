import { describe, expect, it } from 'vitest'
import {
  addRosterName,
  chooseChooserManually,
  createRotation,
  drawNextChooser,
  removeRosterName,
  type SongRotation,
} from './song-rotation.ts'

function rotationWith(...names: string[]): SongRotation {
  let rotation = createRotation()
  for (const name of names) {
    const result = addRosterName(rotation, name)
    if (!result.ok) throw new Error(result.error)
    rotation = result.rotation
  }
  return rotation
}

function drawAll(rotation: SongRotation, times: number, random: () => number) {
  const order: string[] = []
  let current = rotation
  for (let index = 0; index < times; index++) {
    const result = drawNextChooser(current, random)
    if (!result.ok) throw new Error(result.error)
    order.push(result.chooser)
    current = result.rotation
  }
  return order
}

describe('song rotation', () => {
  it('refuses to draw from an empty roster', () => {
    expect(drawNextChooser(createRotation())).toEqual({ ok: false, error: 'EMPTY_ROSTER' })
  })

  it('rejects empty and duplicate names, ignoring case', () => {
    const rotation = rotationWith('Ana')
    expect(addRosterName(rotation, '  ')).toEqual({ ok: false, error: 'INVALID_NAME' })
    expect(addRosterName(rotation, 'ana')).toEqual({ ok: false, error: 'DUPLICATE_NAME' })
  })

  it('never repeats a name inside a cycle', () => {
    const order = drawAll(rotationWith('Ana', 'Bia', 'Caio', 'Davi'), 4, Math.random)
    expect(new Set(order).size).toBe(4)
  })

  it('starts a new cycle after everyone chose, and the last chooser does not open it', () => {
    for (let attempt = 0; attempt < 50; attempt++) {
      const order = drawAll(rotationWith('Ana', 'Bia', 'Caio'), 6, Math.random)
      expect(new Set(order.slice(0, 3)).size).toBe(3)
      expect(new Set(order.slice(3)).size).toBe(3)
      expect(order[3]).not.toBe(order[2])
    }
  })

  it('lets a single person choose again every time', () => {
    expect(drawAll(rotationWith('Ana'), 3, Math.random)).toEqual(['Ana', 'Ana', 'Ana'])
  })

  it('counts a manual choice for the cycle', () => {
    const rotation = rotationWith('Ana', 'Bia')
    const manual = chooseChooserManually(rotation, 'bia')
    if (!manual.ok) throw new Error(manual.error)
    expect(manual.chooser).toBe('Bia')
    const next = drawNextChooser(manual.rotation)
    expect(next.ok && next.chooser).toBe('Ana')
  })

  it('rejects a manual choice for someone outside the roster', () => {
    expect(chooseChooserManually(rotationWith('Ana'), 'Zeca')).toEqual({
      ok: false,
      error: 'UNKNOWN_NAME',
    })
  })

  it('removes a name from the roster and from the cycle', () => {
    const drawn = drawNextChooser(rotationWith('Ana', 'Bia'), () => 0)
    if (!drawn.ok) throw new Error(drawn.error)
    const removed = removeRosterName(drawn.rotation, drawn.chooser)
    expect(removed.roster).toEqual(['Bia'])
    expect(removed.chosenThisCycle).toEqual([])
    expect(removed.lastChooser).toBeNull()
  })
})
