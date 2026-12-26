import { describe, expect, it } from 'vitest'
import type { Card } from '../cards'
import {
  checkStraight,
  checkTrio,
  extendSeries,
  straightJokerEnds,
  type JokerEnd,
  type Series,
  type SeriesResult
} from '../series'

let nextId = 0
const c = (code: string): Card => ({ id: nextId++, code })
const cards = (codes: string) => codes.split(' ').map(c)
const codesOf = (result: SeriesResult) => (result.ok ? result.cards.map((card) => card.code) : null)

function straight(codes: string, jokerEnd?: JokerEnd): Series {
  const result = checkStraight(cards(codes), jokerEnd)
  if (!result.ok) throw new Error(result.reason)
  return { id: 1, owner: 0, kind: 'straight', cards: result.cards, joker: result.joker }
}

describe('checkTrio', () => {
  it.each(['s9 h9 d9', 's9 s9 h9'])('accepts %s', (codes) => {
    expect(checkTrio(cards(codes))).toMatchObject({ ok: true, joker: null })
  })

  it('gives the joker the rank of the trio', () => {
    const trio = cards('s9 h9 bj')
    expect(checkTrio(trio)).toEqual({
      ok: true,
      cards: trio,
      joker: { cardId: trio[2].id, rank: 9, suit: null }
    })
  })

  it.each([
    ['s9 bj rj', 'tooManyJokers'],
    ['s9 h9', 'invalidSeries'],
    ['s9 h9 d8', 'invalidSeries'],
    ['s9 bj', 'invalidSeries']
  ])('rejects %s with %s', (codes, reason) => {
    expect(checkTrio(cards(codes))).toEqual({ ok: false, reason })
  })
})

describe('checkStraight', () => {
  it.each(['c2 c3 c4 c5', 'c1 c2 c3 c4', 'sj sq sk s1'])('accepts %s', (codes) => {
    expect(checkStraight(cards(codes))).toMatchObject({ ok: true, joker: null })
  })

  it('orders the cards low to high with a high ace last', () => {
    expect(codesOf(checkStraight(cards('s1 sk sj sq')))).toEqual(['sj', 'sq', 'sk', 's1'])
  })

  it.each([
    ['sq sk s1 s2', 'invalidSeries'],
    ['h5 h6 h6 h7', 'invalidSeries'],
    ['h5 h6 h7 d8', 'invalidSeries'],
    ['h5 h6 h7', 'invalidSeries'],
    ['h5 h6 bj', 'invalidSeries'],
    ['h5 h6 bj rj', 'tooManyJokers']
  ])('rejects %s with %s', (codes, reason) => {
    expect(checkStraight(cards(codes))).toEqual({ ok: false, reason })
  })

  it('places a joker in an inner gap', () => {
    const run = cards('d8 d5 bj d6')
    const result = checkStraight(run)
    expect(result).toMatchObject({ ok: true, joker: { cardId: run[2].id, rank: 7, suit: 'd' } })
    expect(codesOf(result)).toEqual(['d5', 'd6', 'bj', 'd8'])
    expect(straightJokerEnds(run)).toEqual([])
  })

  it('needs an end for a joker that fits both ends', () => {
    const run = cards('d5 d6 d7 bj')
    expect(checkStraight(run)).toEqual({ ok: false, reason: 'jokerEndNeeded' })
    expect(straightJokerEnds(run)).toEqual(['low', 'high'])
  })

  it.each([
    ['high', 8, ['d5', 'd6', 'd7', 'bj']],
    ['low', 4, ['bj', 'd5', 'd6', 'd7']]
  ] as const)('puts the joker at the %s end', (end, rank, order) => {
    const result = checkStraight(cards('d5 d6 d7 bj'), end)
    expect(result).toMatchObject({ ok: true, joker: { rank, suit: 'd' } })
    expect(codesOf(result)).toEqual(order)
  })

  it('stores a high-ace joker as rank 1', () => {
    const result = checkStraight(cards('sj sq sk bj'), 'high')
    expect(result).toMatchObject({ ok: true, joker: { rank: 1, suit: 's' } })
    expect(codesOf(result)).toEqual(['sj', 'sq', 'sk', 'bj'])
  })

  it('uses the only possible end without being told', () => {
    expect(checkStraight(cards('sq sk s1 bj'))).toMatchObject({ ok: true, joker: { rank: 11 } })
    expect(checkStraight(cards('c1 c2 c3 bj'))).toMatchObject({ ok: true, joker: { rank: 4 } })
  })
})

describe('straightJokerEnds', () => {
  it.each([
    ['sj sq sk bj', ['low', 'high']],
    ['sq sk s1 bj', ['low']],
    ['c1 c2 c3 bj', ['high']],
    ['c1 c2 c3 c4', []]
  ])('for %s is %j', (codes, ends) => {
    expect(straightJokerEnds(cards(codes))).toEqual(ends)
  })
})

describe('extendSeries', () => {
  it('keeps the joker rank when adding to the high end', () => {
    const series = straight('d5 d6 bj d8')
    const result = extendSeries(series, cards('d9'))
    expect(result).toMatchObject({ ok: true, joker: series.joker })
    expect(codesOf(result)).toEqual(['d5', 'd6', 'bj', 'd8', 'd9'])
  })

  it('adds to the low end', () => {
    const result = extendSeries(straight('d5 d6 bj d8'), cards('d4 d3'))
    expect(codesOf(result)).toEqual(['d3', 'd4', 'd5', 'd6', 'bj', 'd8'])
  })

  it('does not move a declared end joker', () => {
    const series = straight('d5 d6 d7 bj', 'high')
    expect(extendSeries(series, cards('d8'))).toEqual({ ok: false, reason: 'invalidSeries' })
    expect(codesOf(extendSeries(series, cards('d9')))).toEqual(['d5', 'd6', 'd7', 'bj', 'd9'])
  })

  it('keeps a high-ace joker high', () => {
    const series = straight('sj sq sk bj', 'high')
    const result = extendSeries(series, cards('s0'))
    expect(result).toMatchObject({ ok: true, joker: series.joker })
    expect(codesOf(result)).toEqual(['s0', 'sj', 'sq', 'sk', 'bj'])
  })

  it('asks for an end when adding a joker that fits both', () => {
    const series = straight('d5 d6 d7 d8')
    expect(extendSeries(series, cards('bj'))).toEqual({ ok: false, reason: 'jokerEndNeeded' })
    expect(extendSeries(series, cards('bj'), 'low')).toMatchObject({ ok: true, joker: { rank: 4 } })
  })

  it('rejects a card of another suit', () => {
    expect(extendSeries(straight('d5 d6 bj d8'), cards('c9'))).toEqual({
      ok: false,
      reason: 'invalidSeries'
    })
  })

  it('rejects a second joker', () => {
    expect(extendSeries(straight('d5 d6 bj d8'), cards('rj'))).toEqual({
      ok: false,
      reason: 'tooManyJokers'
    })
  })

  it('adds to a trio', () => {
    const trio: Series = { id: 2, owner: 1, kind: 'trio', cards: cards('s9 h9 d9'), joker: null }
    expect(extendSeries(trio, cards('c9'))).toMatchObject({ ok: true, joker: null })
  })
})
