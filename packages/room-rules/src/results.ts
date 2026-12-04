import {
  COFFEE_CARD,
  cardNumericValue,
  DECK_CARDS,
  type Deck,
  type RoundResults,
} from '@planpoker/shared'

export function calculateResults(deck: Deck, votes: Record<string, string>): RoundResults {
  const cast = Object.values(votes)

  const distribution = DECK_CARDS[deck]
    .map((card) => ({ card, count: cast.filter((vote) => vote === card).length }))
    .filter((entry) => entry.count > 0)

  const numericVotes = cast.flatMap((vote) => cardNumericValue(vote) ?? [])

  const decisiveVotes = cast.filter((vote) => vote !== COFFEE_CARD)
  const consensus =
    decisiveVotes.length > 0 && decisiveVotes.every((vote) => vote === decisiveVotes[0])

  return {
    distribution,
    average: numericVotes.length > 0 ? sum(numericVotes) / numericVotes.length : null,
    median: median(numericVotes),
    consensus,
  }
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((first, second) => first - second)
  const middle = Math.floor(sorted.length / 2)
  const upper = sorted[middle] ?? 0
  const lower = sorted[middle - 1] ?? upper
  return sorted.length % 2 === 0 ? (lower + upper) / 2 : upper
}
