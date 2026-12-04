import { DECK_CARDS } from '@planpoker/shared'
import { describe, expect, it } from 'vitest'
import { calculateResults } from './results.ts'

describe('calculateResults', () => {
  it('counts the distribution in deck order and skips unused cards', () => {
    const results = calculateResults(DECK_CARDS.fibonacci, { a: '8', b: '3', c: '8', d: '☕' })
    expect(results.distribution).toEqual([
      { card: '3', count: 1 },
      { card: '8', count: 2 },
      { card: '☕', count: 1 },
    ])
  })

  it('averages and takes the median of numeric votes only', () => {
    const results = calculateResults(DECK_CARDS.fibonacci, {
      a: '1',
      b: '2',
      c: '8',
      d: '?',
      e: '☕',
    })
    expect(results.average).toBeCloseTo(11 / 3)
    expect(results.median).toBe(2)
  })

  it('uses the middle pair for an even count of numeric votes', () => {
    const results = calculateResults(DECK_CARDS.fibonacci, { a: '1', b: '3', c: '5', d: '13' })
    expect(results.median).toBe(4)
    expect(results.average).toBe(5.5)
  })

  it('has no average or median without numeric votes', () => {
    const results = calculateResults(DECK_CARDS.fibonacci, { a: '?', b: '☕' })
    expect(results.average).toBeNull()
    expect(results.median).toBeNull()
  })

  it('counts the half card as 0.5 in the modified Fibonacci deck', () => {
    const results = calculateResults(DECK_CARDS['modified-fibonacci'], { a: '½', b: '1', c: '3' })
    expect(results.average).toBeCloseTo(1.5)
    expect(results.median).toBe(1)
  })

  it('averages the powers of two like any numeric deck', () => {
    const results = calculateResults(DECK_CARDS['powers-of-two'], { a: '2', b: '8', c: '?' })
    expect(results.average).toBe(5)
    expect(results.median).toBe(5)
  })

  it('shows only the distribution for T-shirt', () => {
    const results = calculateResults(DECK_CARDS.tshirt, { a: 'M', b: 'L', c: 'M' })
    expect(results.average).toBeNull()
    expect(results.median).toBeNull()
    expect(results.distribution).toEqual([
      { card: 'M', count: 2 },
      { card: 'L', count: 1 },
    ])
  })

  it('reports consensus when all votes are equal', () => {
    expect(calculateResults(DECK_CARDS.fibonacci, { a: '5', b: '5' }).consensus).toBe(true)
    expect(calculateResults(DECK_CARDS.fibonacci, { a: '5' }).consensus).toBe(true)
    expect(calculateResults(DECK_CARDS.fibonacci, { a: '5', b: '8' }).consensus).toBe(false)
  })

  it('ignores coffee when judging consensus', () => {
    expect(calculateResults(DECK_CARDS.fibonacci, { a: '5', b: '5', c: '☕' }).consensus).toBe(true)
    expect(calculateResults(DECK_CARDS.tshirt, { a: 'M', b: '☕' }).consensus).toBe(true)
  })

  it('treats unsure as a vote that breaks consensus', () => {
    expect(calculateResults(DECK_CARDS.fibonacci, { a: '5', b: '?' }).consensus).toBe(false)
  })

  it('has no consensus without decisive votes', () => {
    expect(calculateResults(DECK_CARDS.fibonacci, {}).consensus).toBe(false)
    expect(calculateResults(DECK_CARDS.fibonacci, { a: '☕', b: '☕' }).consensus).toBe(false)
  })
})
