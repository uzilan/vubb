export type Suit = 'c' | 'd' | 'h' | 's'

/** `code` follows the Card.vue codes, e.g. 'h5', 'd0' (10 of diamonds), 's1' (ace), 'bj'. */
export interface Card {
  id: number
  code: string
}

/** Returns values in [0, 1). */
export type Rng = () => number

const SUITS: Suit[] = ['c', 'd', 'h', 's']
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'j', 'q', 'k']
const DECK_CODES = [...SUITS.flatMap((suit) => RANKS.map((rank) => suit + rank)), 'bj', 'rj']

export function mulberry32(seed: number): Rng {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function buildDeck(decks: number): Card[] {
  return Array.from({ length: decks }, () => DECK_CODES)
    .flat()
    .map((code, id) => ({ id, code }))
}

export function shuffle<T>(items: T[], rng: Rng): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function isJoker(code: string): boolean {
  return code === 'bj' || code === 'rj'
}

export function rankOf(code: string): number | null {
  if (isJoker(code)) return null
  return RANKS.indexOf(code[1]) + 1
}

export function suitOf(code: string): Suit | null {
  return isJoker(code) ? null : (code[0] as Suit)
}

export function cardPoints(code: string): number {
  const rank = rankOf(code)
  if (rank === null) return 50
  if (rank === 1) return 25
  return rank >= 10 ? 10 : 5
}
