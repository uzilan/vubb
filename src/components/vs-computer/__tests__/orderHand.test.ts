import { describe, expect, test, vi } from 'vitest'

vi.mock('firebase/compat/app', () => ({
  default: { firestore: vi.fn() }
}))

import { orderHand } from '@/components/vs-computer/orderHand'

const cards = ['ck', 'bj', 'd2', 'c2'].map((code, id) => ({ id, code }))
const codes = (hand: typeof cards) => hand.map((card) => card.code)

describe('orderHand', () => {
  test('by suit, then rank, jokers last', () => {
    expect(codes(orderHand(cards, 'suit', []))).toEqual(['c2', 'ck', 'd2', 'bj'])
  })

  test('by rank, then suit, jokers last', () => {
    expect(codes(orderHand(cards, 'rank', []))).toEqual(['c2', 'd2', 'ck', 'bj'])
  })

  test('by suit, aces go after the kings of their suit', () => {
    const withAces = ['c1', 'bj', 'd2', 'ck', 'd1', 'c2'].map((code, id) => ({ id, code }))

    expect(codes(orderHand(withAces, 'suit', []))).toEqual(['c2', 'ck', 'c1', 'd2', 'd1', 'bj'])
  })

  test('by rank, aces go after kings and before jokers', () => {
    const withAces = ['c1', 'bj', 's2', 'sk', 'd1'].map((code, id) => ({ id, code }))

    expect(codes(orderHand(withAces, 'rank', []))).toEqual(['s2', 'sk', 'c1', 'd1', 'bj'])
  })

  test('custom order first, other cards after in their original order', () => {
    expect(codes(orderHand(cards, 'custom', [2, 0]))).toEqual(['d2', 'ck', 'bj', 'c2'])
  })

  test('leaves the given array untouched', () => {
    orderHand(cards, 'suit', [])

    expect(codes(cards)).toEqual(['ck', 'bj', 'd2', 'c2'])
  })
})
