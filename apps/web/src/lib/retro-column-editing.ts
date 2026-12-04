import { MAX_RETRO_COLUMNS, MIN_RETRO_COLUMNS } from '@sprintkit/shared'

export function canAddRetroColumn(columnCount: number): boolean {
  return columnCount < MAX_RETRO_COLUMNS
}

export function canRemoveRetroColumn(columnCount: number): boolean {
  return columnCount > MIN_RETRO_COLUMNS
}

export function removalNeedsConfirmation(cardCount: number): boolean {
  return cardCount > 0
}

export function canMoveRetroColumn(
  index: number,
  columnCount: number,
  direction: 'earlier' | 'later',
): boolean {
  return direction === 'earlier' ? index > 0 : index < columnCount - 1
}
