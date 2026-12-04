import {
  CANVAS_CARD_HEIGHT,
  CANVAS_CARD_WIDTH,
  CANVAS_GROUP_HEIGHT,
  CANVAS_GROUP_WIDTH,
  type CanvasPoint,
} from '@sprintkit/shared'

export type DropTarget = { kind: 'card'; cardId: string } | { kind: 'group'; groupId: string }

interface PlacedCard extends CanvasPoint {
  id: string
  groupId: string | null
}

interface PlacedGroup extends CanvasPoint {
  id: string
}

function contains(origin: CanvasPoint, width: number, height: number, point: CanvasPoint) {
  return (
    point.x >= origin.x &&
    point.x <= origin.x + width &&
    point.y >= origin.y &&
    point.y <= origin.y + height
  )
}

/**
 * Groups win over the cards inside them, because their footprint already covers those cards and
 * dropping anywhere on the group should mean "join it".
 */
export function findDropTarget(
  point: CanvasPoint,
  draggedCardId: string,
  cards: PlacedCard[],
  groups: PlacedGroup[],
): DropTarget | null {
  const group = groups.find((candidate) =>
    contains(candidate, CANVAS_GROUP_WIDTH, CANVAS_GROUP_HEIGHT, point),
  )
  if (group) return { kind: 'group', groupId: group.id }
  const card = cards.find(
    (candidate) =>
      candidate.id !== draggedCardId &&
      candidate.groupId === null &&
      contains(candidate, CANVAS_CARD_WIDTH, CANVAS_CARD_HEIGHT, point),
  )
  return card ? { kind: 'card', cardId: card.id } : null
}
