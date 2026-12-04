import { describe, expect, it } from 'vitest'
import { cardNumericValue, DECK_CARDS, DECKS, deckIsNumeric, isCardOfDeck } from './decks.ts'

describe('decks', () => {
  it('defines the Fibonacci and T-shirt decks from the PRD', () => {
    expect(DECK_CARDS.fibonacci).toEqual(['0', '1', '2', '3', '5', '8', '13', '21', '?', '☕'])
    expect(DECK_CARDS.tshirt).toEqual(['XS', 'S', 'M', 'L', 'XL', '?', '☕'])
  })

  it('offers the modified Fibonacci and powers of two presets', () => {
    expect(DECK_CARDS['modified-fibonacci']).toEqual([
      '0',
      '½',
      '1',
      '2',
      '3',
      '5',
      '8',
      '13',
      '20',
      '40',
      '100',
      '?',
      '☕',
    ])
    expect(DECK_CARDS['powers-of-two']).toEqual(['1', '2', '4', '8', '16', '32', '64', '?', '☕'])
  })

  it('ends every deck with "?" and the coffee break', () => {
    for (const deck of DECKS) {
      expect(DECK_CARDS[deck].slice(-2)).toEqual(['?', '☕'])
    }
  })

  it('accepts only cards that belong to the deck', () => {
    expect(isCardOfDeck('fibonacci', '13')).toBe(true)
    expect(isCardOfDeck('fibonacci', 'XL')).toBe(false)
    expect(isCardOfDeck('tshirt', 'XL')).toBe(true)
    expect(isCardOfDeck('tshirt', '5')).toBe(false)
    expect(isCardOfDeck('modified-fibonacci', '½')).toBe(true)
    expect(isCardOfDeck('fibonacci', '½')).toBe(false)
    expect(isCardOfDeck('powers-of-two', '16')).toBe(true)
    expect(isCardOfDeck('powers-of-two', '3')).toBe(false)
  })
})

describe('cardNumericValue', () => {
  it('reads digit cards and the half card', () => {
    expect(cardNumericValue('8')).toBe(8)
    expect(cardNumericValue('0')).toBe(0)
    expect(cardNumericValue('½')).toBe(0.5)
  })

  it('has no value for sizes, unsure and the coffee break', () => {
    expect(cardNumericValue('?')).toBeNull()
    expect(cardNumericValue('☕')).toBeNull()
    expect(cardNumericValue('XS')).toBeNull()
  })
})

describe('deckIsNumeric', () => {
  it('is true for every deck except T-shirt', () => {
    expect(deckIsNumeric('fibonacci')).toBe(true)
    expect(deckIsNumeric('modified-fibonacci')).toBe(true)
    expect(deckIsNumeric('powers-of-two')).toBe(true)
    expect(deckIsNumeric('tshirt')).toBe(false)
  })
})
