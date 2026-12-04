export const COFFEE_CARD = '☕'
export const UNSURE_CARD = '?'
const HALF_CARD = '½'

export const DECK_CARDS = {
  fibonacci: ['0', '1', '2', '3', '5', '8', '13', '21', UNSURE_CARD, COFFEE_CARD],
  tshirt: ['XS', 'S', 'M', 'L', 'XL', UNSURE_CARD, COFFEE_CARD],
  'modified-fibonacci': [
    '0',
    HALF_CARD,
    '1',
    '2',
    '3',
    '5',
    '8',
    '13',
    '20',
    '40',
    '100',
    UNSURE_CARD,
    COFFEE_CARD,
  ],
  'powers-of-two': ['1', '2', '4', '8', '16', '32', '64', UNSURE_CARD, COFFEE_CARD],
} as const

export const DECKS = Object.keys(DECK_CARDS) as [Deck, ...Deck[]]

export type Deck = keyof typeof DECK_CARDS

export const DEFAULT_DECK: Deck = 'fibonacci'

export function isCardOfDeck(deck: Deck, card: string): boolean {
  return (DECK_CARDS[deck] as readonly string[]).includes(card)
}

// Null for cards with no size: the T-shirt sizes, "?" and the coffee break.
export function cardNumericValue(card: string): number | null {
  if (card === HALF_CARD) return 0.5
  return /^\d+$/.test(card) ? Number(card) : null
}

// Only decks with numeric cards get an average and a median.
export function deckIsNumeric(deck: Deck): boolean {
  return DECK_CARDS[deck].some((card) => cardNumericValue(card) !== null)
}
