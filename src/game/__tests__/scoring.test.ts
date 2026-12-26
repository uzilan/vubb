import { describe, expect, it } from 'vitest'
import type { Card } from '../cards'
import { handPoints } from '../scoring'
import type { Series } from '../series'

let nextId = 0
const c = (code: string): Card => ({ id: nextId++, code })
const cards = (codes: string) => codes.split(' ').map(c)

const straight = (codes: string, joker: Series['joker']): Series => ({
  id: 1,
  owner: 0,
  kind: 'straight',
  cards: cards(codes),
  joker
})

const trio = (codes: string, joker: Series['joker']): Series => ({
  id: 2,
  owner: 0,
  kind: 'trio',
  cards: cards(codes),
  joker
})

describe('handPoints', () => {
  it('sums card points for a hand with an empty table', () => {
    expect(handPoints(cards('h2 c0 s1 bj'), [])).toBe(90)
  })

  it('scores a card matching a straight joker at 50', () => {
    const table = [straight('d6 d7 d9', { cardId: 99, rank: 8, suit: 'd' })]
    expect(handPoints(cards('d8'), table)).toBe(50)
  })

  it('ignores trio jokers, which do not trigger the substitute rule', () => {
    const table = [trio('h8 s8 bj', { cardId: 99, rank: 8, suit: null })]
    expect(handPoints(cards('d8'), table)).toBe(5)
  })

  it('scores an ace-high straight joker (stored as rank 1) at 50', () => {
    const table = [straight('sj sq sk', { cardId: 99, rank: 1, suit: 's' })]
    expect(handPoints(cards('s1'), table)).toBe(50)
  })

  it('returns 0 for an empty hand', () => {
    expect(handPoints([], [straight('d6 d7 d9', { cardId: 99, rank: 8, suit: 'd' })])).toBe(0)
  })
})
