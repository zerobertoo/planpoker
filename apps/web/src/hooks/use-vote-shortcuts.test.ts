import { describe, expect, it } from 'vitest'
import { voteForShortcut } from './use-vote-shortcuts.ts'

const CARDS = ['3', '6', '9', '?']

describe('voteForShortcut', () => {
  it('picks the card at the pressed position, not the one with that face value', () => {
    expect(voteForShortcut('1', CARDS, null)).toBe('3')
    expect(voteForShortcut('2', CARDS, null)).toBe('6')
    expect(voteForShortcut('4', CARDS, '3')).toBe('?')
  })

  it('takes the vote back when the chosen card is pressed again', () => {
    expect(voteForShortcut('2', CARDS, '6')).toBeNull()
  })

  it('means nothing for keys past the deck or outside the number row', () => {
    expect(voteForShortcut('5', CARDS, null)).toBeUndefined()
    expect(voteForShortcut('a', CARDS, null)).toBeUndefined()
    expect(voteForShortcut('Enter', CARDS, null)).toBeUndefined()
  })

  it('reaches the tenth card with zero', () => {
    const cards = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
    expect(voteForShortcut('0', cards, null)).toBe('10')
  })
})
