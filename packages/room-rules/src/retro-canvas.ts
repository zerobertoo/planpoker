import {
  CANVAS_CARD_HEIGHT,
  CANVAS_CARD_WIDTH,
  CANVAS_LANE_HEADER_HEIGHT,
  CANVAS_LANE_PADDING,
  CANVAS_NOTE_GAP,
  CANVAS_NOTES_PER_ROW,
  type CanvasPoint,
  clampToCanvas,
  MAX_CANVAS_HEIGHT,
} from '@sprintkit/shared'

export const MIN_CARDS_PER_GROUP = 2

/** A group needs at least two cards; one left alone goes back to being a plain card. */
export function dropUndersizedGroups<
  Card extends { groupId: string | null },
  Group extends { id: string },
>(cards: Card[], groups: Group[]): { cards: Card[]; groups: Group[] } {
  const sizes = new Map<string, number>()
  for (const card of cards) {
    if (card.groupId) sizes.set(card.groupId, (sizes.get(card.groupId) ?? 0) + 1)
  }
  const keptIds = new Set(
    groups.filter(({ id }) => (sizes.get(id) ?? 0) >= MIN_CARDS_PER_GROUP).map(({ id }) => id),
  )
  return {
    groups: groups.filter(({ id }) => keptIds.has(id)),
    cards: cards.map((card) =>
      card.groupId && !keptIds.has(card.groupId) ? { ...card, groupId: null } : card,
    ),
  }
}

function overlaps(first: CanvasPoint, second: CanvasPoint): boolean {
  return (
    Math.abs(first.x - second.x) < CANVAS_CARD_WIDTH &&
    Math.abs(first.y - second.y) < CANVAS_CARD_HEIGHT
  )
}

/**
 * Where a new card appears: the first free cell of the lane's grid, row by row from the top left.
 * It only looks at the lane and at what is already placed, never at who wrote the card or when.
 */
export function spawnSlot(placed: CanvasPoint[], laneIndex: number): CanvasPoint {
  const lastY = MAX_CANVAS_HEIGHT - CANVAS_CARD_HEIGHT
  const stepX = CANVAS_CARD_WIDTH + CANVAS_NOTE_GAP
  const stepY = CANVAS_CARD_HEIGHT + CANVAS_NOTE_GAP
  for (let y = CANVAS_LANE_HEADER_HEIGHT; y <= lastY; y += stepY) {
    for (let column = 0; column < CANVAS_NOTES_PER_ROW; column += 1) {
      const candidate = { x: laneIndex + CANVAS_LANE_PADDING + column * stepX, y }
      if (!placed.some((card) => overlaps(card, candidate))) return candidate
    }
  }
  return { x: laneIndex + CANVAS_LANE_PADDING, y: lastY }
}

/**
 * Cards follow the column they sit over when columns are reordered or removed, keeping their offset
 * inside the lane. A card whose column is gone is only clamped into the remaining lanes.
 */
export function relayoutAfterColumnChange(
  cards: CanvasPoint[],
  previousOrder: string[],
  nextOrder: string[],
): CanvasPoint[] {
  const lastLane = previousOrder.length - 1
  return cards.map((card) => {
    const centre = card.x + CANVAS_CARD_WIDTH / 2
    const previousLane = Math.min(Math.max(Math.floor(centre), 0), lastLane)
    const columnId = previousOrder[previousLane]
    const nextLane = columnId === undefined ? -1 : nextOrder.indexOf(columnId)
    const shifted = nextLane === -1 ? card : { x: card.x + (nextLane - previousLane), y: card.y }
    const inside = clampToCanvas(shifted, nextOrder.length)
    return inside.x === shifted.x && inside.y === shifted.y ? shifted : inside
  })
}
