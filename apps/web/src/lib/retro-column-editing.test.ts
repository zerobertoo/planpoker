import { MAX_RETRO_COLUMNS } from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import {
  canAddRetroColumn,
  canMoveRetroColumn,
  canRemoveRetroColumn,
  removalNeedsConfirmation,
} from './retro-column-editing.ts'

describe('retro column editing rules', () => {
  it('stops adding at the maximum number of columns', () => {
    expect(canAddRetroColumn(MAX_RETRO_COLUMNS - 1)).toBe(true)
    expect(canAddRetroColumn(MAX_RETRO_COLUMNS)).toBe(false)
  })

  it('never lets the last column be removed', () => {
    expect(canRemoveRetroColumn(2)).toBe(true)
    expect(canRemoveRetroColumn(1)).toBe(false)
  })

  it('asks for confirmation only when the column has cards', () => {
    expect(removalNeedsConfirmation(0)).toBe(false)
    expect(removalNeedsConfirmation(1)).toBe(true)
  })

  it('only moves a column within the list', () => {
    expect(canMoveRetroColumn(0, 3, 'earlier')).toBe(false)
    expect(canMoveRetroColumn(0, 3, 'later')).toBe(true)
    expect(canMoveRetroColumn(2, 3, 'later')).toBe(false)
    expect(canMoveRetroColumn(2, 3, 'earlier')).toBe(true)
  })
})
