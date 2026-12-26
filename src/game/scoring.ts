import { cardPoints, rankOf, suitOf, type Card } from './cards'
import type { Series } from './series'

/** A card left in hand that matches a straight's joker scores 50 instead of its normal points. */
function cardValue(card: Card, table: Series[]): number {
  const rank = rankOf(card.code)
  const suit = suitOf(card.code)
  const substitutes = table.some(
    ({ kind, joker }) =>
      kind === 'straight' && joker !== null && joker.rank === rank && joker.suit === suit
  )
  return substitutes ? 50 : cardPoints(card.code)
}

export function handPoints(hand: Card[], table: Series[]): number {
  return hand.reduce((total, card) => total + cardValue(card, table), 0)
}
