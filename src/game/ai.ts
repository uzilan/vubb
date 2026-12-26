import { cardPoints, isJoker, rankOf, suitOf, type Card } from './cards'
import { findMaxLayDowns } from './combos'
import type { Move } from './moves'
import { extendSeries, type JokerEnd, type Series } from './series'
import type { PlayerView } from './state'

/** How to add `card` to `series`, or null if it doesn't fit. */
function fit(series: Series, card: Card): { jokerEnd?: JokerEnd } | null {
  for (const jokerEnd of [undefined, 'low', 'high'] as const) {
    if (extendSeries(series, [card], jokerEnd).ok) return jokerEnd ? { jokerEnd } : {}
  }
  return null
}

/** The ace counts both below the two and above the king. */
const positions = (rank: number) => (rank === 1 ? [1, 14] : [rank])

/** Whether two cards of different ranks could end up in the same straight. */
function neighbours(a: Card, b: Card): boolean {
  if (isJoker(a.code) || suitOf(a.code) !== suitOf(b.code)) return false
  const [rankA, rankB] = [rankOf(a.code)!, rankOf(b.code)!]
  return (
    rankA !== rankB &&
    positions(rankA).some((x) => positions(rankB).some((y) => Math.abs(x - y) <= 2))
  )
}

/** The ranks held most often, one for each trio the set asks for. */
function trioRanks(cards: Card[], trios: number): number[] {
  const counts = new Map<number, number>()
  for (const { code } of cards) {
    const rank = rankOf(code)
    if (rank !== null) counts.set(rank, (counts.get(rank) ?? 0) + 1)
  }
  return [...counts]
    .sort(([rankA, a], [rankB, b]) => b - a || rankA - rankB)
    .slice(0, trios)
    .map(([rank]) => rank)
}

/** How much `card` is worth keeping; 0 is not at all. */
function usefulness({ hand, table, players, seat, setRule }: PlayerView, card: Card): number {
  if (players[seat].hasPlayed) return table.some((series) => fit(series, card)) ? 1 : 0
  const others = hand.filter((other) => other.id !== card.id)
  const rank = rankOf(card.code)!
  // Pairs beyond the trios needed would crowd out the straights.
  const forTrio = trioRanks([...others, card], setRule.trios).includes(rank)
    ? others.filter((other) => rankOf(other.code) === rank).length
    : 0
  const forStraight = setRule.straights
    ? others.filter((other) => neighbours(card, other)).length
    : 0
  return forTrio + forStraight
}

/** Swaps a hand card for a joker on the table, preferably moving the joker to an own series. */
function findSwap({ hand, table, seat }: PlayerView): Move | null {
  for (const source of table) {
    const { joker } = source
    if (source.kind !== 'straight' || !joker) continue
    const card = hand.find(({ code }) => rankOf(code) === joker.rank && suitOf(code) === joker.suit)
    if (!card) continue
    const freed = source.cards.find(({ id }) => id === joker.cardId)!
    const swapped = {
      ...source,
      cards: source.cards.map((other) => (other === freed ? card : other)),
      joker: null
    }
    const targets = table
      .map((series) => (series === source ? swapped : series))
      .filter((series) => !series.joker)
    const ordered = [
      ...targets.filter((series) => series.owner === seat),
      ...targets.filter((series) => series.owner !== seat)
    ]
    for (const target of ordered) {
      const how = fit(target, freed)
      if (how)
        return {
          type: 'swapJoker',
          seriesId: source.id,
          cardId: card.id,
          jokerTo: { seriesId: target.id, ...how }
        }
    }
  }
  return null
}

function findAddition({ hand, table }: PlayerView): Move | null {
  for (const card of hand) {
    for (const series of table) {
      const how = fit(series, card)
      if (how) return { type: 'addToSeries', seriesId: series.id, cardIds: [card.id], ...how }
    }
  }
  return null
}

function discard(view: PlayerView): Extract<Move, { type: 'discard' }> {
  const naturals = view.hand.filter((card) => !isJoker(card.code))
  const [worst] = (naturals.length ? naturals : view.hand)
    .map((card) => ({ card, worth: usefulness(view, card) }))
    .sort((a, b) => a.worth - b.worth || cardPoints(b.card.code) - cardPoints(a.card.code))
  return { type: 'discard', cardId: worst.card.id }
}

/** Useful, and not what would be thrown away again, which players could repeat forever. */
function wants(view: PlayerView, card: Card): boolean {
  if (isJoker(card.code) && !view.players[view.seat].hasPlayed) return true
  if (!usefulness(view, card)) return false
  return discard({ ...view, hand: [...view.hand, card] }).cardId !== card.id
}

function playMove(view: PlayerView): Move {
  if (!view.players[view.seat].hasPlayed) {
    const [groups] = findMaxLayDowns(view.hand, view.setRule)
    return groups ? { type: 'layDown', groups } : discard(view)
  }
  return findSwap(view) ?? findAddition(view) ?? discard(view)
}

/** The computer's decision for `view.seat`, which must be the seat to act. */
export function chooseMove(view: PlayerView): Move {
  const { phase, discardTop, hand } = view
  const wanted = discardTop !== null && wants(view, discardTop)
  if (phase.kind === 'draw') return { type: wanted ? 'takeDiscard' : 'drawPile' }
  if (phase.kind === 'buying') {
    const buys = wanted && !view.players[view.seat].hasPlayed && hand.length < 14
    return { type: buys ? 'buy' : 'pass' }
  }
  return playMove(view)
}
