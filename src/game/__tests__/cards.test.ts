import { describe, expect, it } from 'vitest'
import { buildDeck, cardPoints, mulberry32, rankOf, shuffle, suitOf } from '../cards'

describe('buildDeck', () => {
  const deck = buildDeck(2)

  it('has 54 cards per deck with unique ids', () => {
    expect(deck).toHaveLength(108)
    expect(deck.map((card) => card.id)).toEqual([...Array(108).keys()])
  })

  it('has two of each card and four jokers', () => {
    expect(deck.filter((card) => card.code === 'h5')).toHaveLength(2)
    expect(deck.filter((card) => card.code === 'bj' || card.code === 'rj')).toHaveLength(4)
  })
})

describe('shuffle', () => {
  const items = [...Array(20).keys()]

  it('is deterministic for a seed', () => {
    expect(shuffle(items, mulberry32(1))).toEqual(shuffle(items, mulberry32(1)))
  })

  it('keeps the same elements without mutating the input', () => {
    const input = [...items]
    const result = shuffle(input, mulberry32(1))

    expect(input).toEqual(items)
    expect(result).not.toEqual(items)
    expect([...result].sort((a, b) => a - b)).toEqual(items)
  })
})

describe('card codes', () => {
  it('reads rank and suit', () => {
    expect(['s1', 'd0', 'cj', 'hq', 'hk', 'bj'].map(rankOf)).toEqual([1, 10, 11, 12, 13, null])
    expect(suitOf('hq')).toBe('h')
    expect(suitOf('rj')).toBeNull()
  })

  it('scores card points', () => {
    expect(['c2', 'c9', 'c0', 'ck', 'c1', 'rj'].map(cardPoints)).toEqual([5, 5, 10, 10, 25, 50])
  })
})
