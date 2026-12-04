export const COFFEE_CARD = '☕'
export const UNSURE_CARD = '?'

export const DECK_CARDS = {
  fibonacci: ['0', '1', '2', '3', '5', '8', '13', '21', UNSURE_CARD, COFFEE_CARD],
  tshirt: ['XS', 'S', 'M', 'L', 'XL', UNSURE_CARD, COFFEE_CARD],
} as const

export const DECKS = Object.keys(DECK_CARDS) as [Deck, ...Deck[]]

export type Deck = keyof typeof DECK_CARDS

export function isCardOfDeck(deck: Deck, card: string): boolean {
  return (DECK_CARDS[deck] as readonly string[]).includes(card)
}

export function isNumericCard(card: string): boolean {
  return /^\d+$/.test(card)
}
