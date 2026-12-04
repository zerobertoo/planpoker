import { COFFEE_CARD, DECK_CARDS, type Deck, UNSURE_CARD } from '@planpoker/shared'

export interface ExtremeCards {
  lowest: string
  highest: string
}

// Only meaningful cards count: "?" and the coffee break say nothing about size.
export function findExtremeCards(deck: Deck, votes: Record<string, string>): ExtremeCards | null {
  const order: readonly string[] = DECK_CARDS[deck]
  const positions = Object.values(votes)
    .filter((card) => card !== UNSURE_CARD && card !== COFFEE_CARD)
    .map((card) => order.indexOf(card))
    .filter((position) => position >= 0)
  if (positions.length === 0) return null

  const lowest = order[Math.min(...positions)]
  const highest = order[Math.max(...positions)]
  if (lowest === undefined || highest === undefined || lowest === highest) return null
  return { lowest, highest }
}

export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = words.slice(0, 2).map((word) => Array.from(word)[0] ?? '')
  return letters.join('').toUpperCase()
}

const AVATAR_COLORS = ['mint', 'peach', 'lilac', 'olive', 'blue', 'rose'] as const
export type AvatarColor = (typeof AVATAR_COLORS)[number]

export function avatarColorOf(participantId: string): AvatarColor {
  let hash = 0
  for (const character of participantId) hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  return AVATAR_COLORS[hash % AVATAR_COLORS.length] ?? 'mint'
}
