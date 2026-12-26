import { isJoker, rankOf, suitOf, type Suit } from '@/game/cards'

const SUIT_SYMBOLS: Record<Suit, string> = { c: '♣', d: '♦', h: '♥', s: '♠' }
const RANK_LETTERS: Record<number, string> = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }

export const rankSuitLabel = (rank: number, suit: Suit | null): string =>
  `${RANK_LETTERS[rank] ?? rank}${suit ? SUIT_SYMBOLS[suit] : ''}`

/** A card as written in running text, e.g. '10♦'. */
export const cardLabel = (code: string): string =>
  isJoker(code) ? '🃏' : rankSuitLabel(rankOf(code)!, suitOf(code))
