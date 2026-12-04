import { describe, expect, it } from 'vitest'
import { DECK_CARDS, isCardOfDeck, isNumericCard } from './decks.ts'

describe('decks', () => {
  it('defines the Fibonacci and T-shirt decks from the PRD', () => {
    expect(DECK_CARDS.fibonacci).toEqual(['0', '1', '2', '3', '5', '8', '13', '21', '?', '☕'])
    expect(DECK_CARDS.tshirt).toEqual(['XS', 'S', 'M', 'L', 'XL', '?', '☕'])
  })

  it('accepts only cards that belong to the deck', () => {
    expect(isCardOfDeck('fibonacci', '13')).toBe(true)
    expect(isCardOfDeck('fibonacci', 'XL')).toBe(false)
    expect(isCardOfDeck('tshirt', 'XL')).toBe(true)
    expect(isCardOfDeck('tshirt', '5')).toBe(false)
  })

  it('treats only digit cards as numeric', () => {
    expect(isNumericCard('8')).toBe(true)
    expect(isNumericCard('?')).toBe(false)
    expect(isNumericCard('☕')).toBe(false)
    expect(isNumericCard('XS')).toBe(false)
  })
})
