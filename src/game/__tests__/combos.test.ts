import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../cards'
import { findMaxLayDowns } from '../combos'
import { applyMove, type LayDownGroup } from '../moves'
import { SETS } from '../state'
import { stateWith } from './helpers'

/**
 * Searches the hand for set number `set` (1-based) and checks that every option is accepted by
 * `applyMove`. Groups come back as sorted card codes.
 */
function find(set: number, codes: string, cap?: number) {
  const state = stateWith({
    hands: [codes.split(' '), ['h2'], ['d4'], ['ck']],
    drawPile: ['c2'],
    discardPile: ['h9'],
    current: 0,
    phase: { kind: 'play' },
    setIndex: set - 1
  })
  const { hand } = state.players[0]
  const options = findMaxLayDowns(hand, SETS[set - 1], cap)
  return options.map((groups: LayDownGroup[]) => {
    const result = applyMove(state, 0, { type: 'layDown', groups }, mulberry32(1))
    expect(result).toMatchObject({ ok: true })
    return groups.map(({ kind, cardIds, jokerEnd }) => ({
      kind,
      cards: cardIds.map((id) => hand.find((card) => card.id === id)!.code).sort(),
      ...(jokerEnd && { jokerEnd })
    }))
  })
}

const sizeOf = (option: { cards: string[] }[]) => option.flatMap(({ cards }) => cards).length

describe('findMaxLayDowns', () => {
  it('fills a gap with the joker', () => {
    const options = find(2, 'd5 d6 d8 bj sq hq dq')

    expect(options).toHaveLength(1)
    expect(options[0]).toHaveLength(2)
    expect(options[0]).toEqual(
      expect.arrayContaining([
        { kind: 'straight', cards: ['bj', 'd5', 'd6', 'd8'] },
        { kind: 'trio', cards: ['dq', 'hq', 'sq'] }
      ])
    )
  })

  it('only returns options laying down the most cards', () => {
    const options = find(1, 's9 h9 d9 c9 ck dk hk c2')

    expect(options.length).toBeGreaterThan(0)
    for (const option of options) {
      expect(sizeOf(option)).toBe(7)
      expect(option).toContainEqual({ kind: 'trio', cards: ['c9', 'd9', 'h9', 's9'] })
    }
  })

  it('orders options by points, highest first', () => {
    const options = find(1, 'ck dk hk cq dq hq c3 d3 h3')

    expect(options).toHaveLength(3)
    expect(options.map(sizeOf)).toEqual([6, 6, 6])
    expect(options[0].flatMap(({ cards }) => cards)).not.toContain('c3')
  })

  it('gives one option per end for an ambiguous joker', () => {
    const options = find(3, 'd5 d6 d7 bj sj sq sk s1')

    expect(options).toHaveLength(2)
    const ends = options.map((option) => option.find((group) => group.jokerEnd)?.jokerEnd)
    expect(ends.sort()).toEqual(['high', 'low'])
    expect(find(3, 'd5 d6 d7 bj sj sq sk s1', 1)).toHaveLength(1)
  })

  it('takes the ace low and high', () => {
    const options = find(3, 'c1 c2 c3 c4 sj sq sk s1')

    expect(options).toHaveLength(1)
    expect(options[0].map(({ kind }) => kind)).toEqual(['straight', 'straight'])
  })

  it('uses at most one joker per series and counts identical jokers once', () => {
    const options = find(1, 's9 h9 ck dk bj rj c2')

    expect(options).toHaveLength(1)
    expect(options[0]).toHaveLength(2)
    for (const { cards } of options[0]) {
      expect(cards.filter((code) => code === 'bj' || code === 'rj')).toHaveLength(1)
    }
  })

  it('counts options using different copies of a card once', () => {
    expect(find(1, 's9 s9 h9 h9 ck ck dk')).toHaveLength(1)
  })

  it('lays down two identical series from the two decks', () => {
    const options = find(3, 'h4 h4 h5 h5 h6 h6 h7 h7')

    expect(options[0].map(({ cards }) => cards)).toEqual([
      ['h4', 'h5', 'h6', 'h7'],
      ['h4', 'h5', 'h6', 'h7']
    ])
  })

  it('returns nothing when the set cannot be met', () => {
    expect(find(1, 'sq sk s1 s2 h3 d3 c7')).toEqual([])
  })

  it.each([
    [4, 'c5 d5 h5 s5 c6 d6 h6 s6 c7 d7 h7 s7 c5 d5 h6 s6 bj rj bj rj'],
    [7, 'h3 h4 h5 h6 h7 h8 h9 h0 hj hq s3 s4 s5 s6 s7 s8 bj rj bj rj']
  ])('returns for a 20-card hand in set %i', (set, hand) => {
    const options = find(set, hand)

    expect(options.length).toBeGreaterThan(0)
    expect(options.length).toBeLessThanOrEqual(10)
    // Three series can hold only three of the four jokers.
    expect(sizeOf(options[0])).toBe(19)
  })
})
