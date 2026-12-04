export type RetroLiveItem = { card: string } | { group: string }

/** A cursor carries only who and where. Never a card id, a hover target or a selection. */
export interface RetroLiveCursor {
  participantId: string
  x: number
  y: number
}

/** A drag has no actor: everyone sees that an item is moving, not who moves it. */
export interface RetroLiveDrag {
  item: RetroLiveItem
  x: number
  y: number
}

export interface RetroLiveFrame {
  cursors: RetroLiveCursor[]
  drags: RetroLiveDrag[]
}

/**
 * Cursors only exist while discussing (no drafts or new cards then, so a cursor can never line up
 * with an authoring event) and never while everyone may arrange (they would attribute the drags).
 */
export function areCursorsActive(room: {
  cursorsEnabled: boolean
  stage: 'writing' | 'discussing'
  arrangeMode: 'facilitator' | 'everyone'
}): boolean {
  return room.cursorsEnabled && room.stage === 'discussing' && room.arrangeMode !== 'everyone'
}

export function retroLiveItemKey(item: RetroLiveItem): string {
  return 'card' in item ? `card:${item.card}` : `group:${item.group}`
}
