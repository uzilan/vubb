import { rankOf, suitOf, type Card } from '@/game/cards'
import type { SortMode } from '@/stores/VsComputerStore'

/** Jokers have neither suit nor rank and go last. Aces go after kings. */
function sortKey(code: string, mode: 'suit' | 'rank'): number {
  const rank = rankOf(code)
  if (rank === null) return 1000
  const suit = 'cdhs'.indexOf(suitOf(code)!)
  const height = rank === 1 ? 14 : rank
  return mode === 'suit' ? suit * 100 + height : height * 10 + suit
}

export function orderHand(cards: Card[], mode: SortMode, customOrder: number[]): Card[] {
  if (mode !== 'custom') {
    return [...cards].sort((a, b) => sortKey(a.code, mode) - sortKey(b.code, mode))
  }
  const position = new Map(customOrder.map((id, i) => [id, i]))
  const at = (card: Card) => position.get(card.id) ?? customOrder.length
  return [...cards].sort((a, b) => at(a) - at(b))
}
