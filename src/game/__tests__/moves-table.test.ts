import { describe, expect, it } from 'vitest'
import { mulberry32, type Card } from '../cards'
import { applyMove, type LayDownGroup, type Move } from '../moves'
import type { Series } from '../series'
import type { GameState } from '../state'
import { countCards, stateWith } from './helpers'

const codes = (cards: Card[]) => cards.map((card) => card.code)

/** Applies a move and checks that the input state was left alone. */
function apply(state: GameState, seat: number, move: Move) {
  const before = structuredClone(state)
  const result = applyMove(state, seat, move, mulberry32(1))
  expect(state).toEqual(before)
  return result
}

function play(state: GameState, seat: number, move: Move): GameState {
  const result = apply(state, seat, move)
  if (!result.ok) throw new Error(result.reason)
  return result.state
}

const reject = (reason: string) => ({ ok: false, reason })

/** Table cards get ids from 1000 up, ten per series. */
function series(
  id: number,
  kind: Series['kind'],
  cardCodes: string[],
  joker?: [number, 'd' | null]
) {
  const cards = cardCodes.map((code, i) => ({ id: 1000 + id * 10 + i, code }))
  const jokerCard = cards.find(({ code }) => code === 'bj')
  return {
    id,
    owner: 1,
    kind,
    cards,
    joker: joker ? { cardId: jokerCard!.id, rank: joker[0], suit: joker[1] } : null
  }
}

/** Seat 0 to play with `hand`. */
function playing(
  hand: string[],
  { setIndex = 0, table = [] as Series[], hasPlayed = false } = {}
): GameState {
  const state = stateWith({
    hands: [hand, ['h2', 'h3'], ['d4'], ['ck']],
    drawPile: ['c2'],
    discardPile: ['h9'],
    current: 0,
    phase: { kind: 'play' },
    setIndex,
    table
  })
  state.players[0].hasPlayed = hasPlayed
  return state
}

/** A group of the cards at these positions in seat 0's hand. */
const group = (
  state: GameState,
  kind: LayDownGroup['kind'],
  positions: number[],
  jokerEnd?: LayDownGroup['jokerEnd']
): LayDownGroup => ({
  kind,
  cardIds: positions.map((i) => state.players[0].hand[i].id),
  jokerEnd
})

const layDown = (...groups: LayDownGroup[]): Move => ({ type: 'layDown', groups })

const idsOf = (state: GameState, ...positions: number[]) =>
  positions.map((i) => state.players[0].hand[i].id)

const TWO_TRIOS = ['s9', 'h9', 'd9', 'ck', 'dk', 'hk', 'c2', 'd5']

describe('laying down', () => {
  const twoTrios = (state: GameState) =>
    layDown(group(state, 'trio', [0, 1, 2]), group(state, 'trio', [3, 4, 5]))

  it('puts the series on the table', () => {
    const before = playing(TWO_TRIOS)
    const next = play(before, 0, twoTrios(before))
    expect(next.table.map(({ id, owner, kind }) => ({ id, owner, kind }))).toEqual([
      { id: 0, owner: 0, kind: 'trio' },
      { id: 1, owner: 0, kind: 'trio' }
    ])
    expect(next.table.map((s) => codes(s.cards))).toEqual([
      ['s9', 'h9', 'd9'],
      ['ck', 'dk', 'hk']
    ])
    expect(next.nextSeriesId).toBe(2)
    expect(next.players[0].hasPlayed).toBe(true)
    expect(codes(next.players[0].hand)).toEqual(['c2', 'd5'])
    expect(next.phase).toEqual({ kind: 'play' })
    expect(next.history.at(-1)).toEqual({ seat: 0, type: 'layDown', cardCode: null })
    expect(countCards(next)).toBe(countCards(before))
  })

  it('allows two trios of the same rank', () => {
    const before = playing(['s9', 'h9', 'd9', 'c9', 's9', 'h9', 'c2'])
    expect(apply(before, 0, twoTrios(before)).ok).toBe(true)
  })

  it('allows two straights back to back', () => {
    const before = playing(['h3', 'h4', 'h5', 'h6', 'h7', 'h8', 'h9', 'h0', 'c2'], { setIndex: 2 })
    const next = play(
      before,
      0,
      layDown(group(before, 'straight', [0, 1, 2, 3]), group(before, 'straight', [4, 5, 6, 7]))
    )
    expect(next.table).toHaveLength(2)
  })

  it('records where a straight puts its joker', () => {
    const before = playing(['s9', 'h9', 'd9', 'd5', 'd6', 'd7', 'bj', 'c2'], { setIndex: 1 })
    const trio = group(before, 'trio', [0, 1, 2])
    expect(apply(before, 0, layDown(trio, group(before, 'straight', [3, 4, 5, 6])))).toEqual(
      reject('jokerEndNeeded')
    )
    const next = play(before, 0, layDown(trio, group(before, 'straight', [3, 4, 5, 6], 'high')))
    expect(next.table[1].joker).toEqual({
      cardId: before.players[0].hand[6].id,
      rank: 8,
      suit: 'd'
    })
  })

  it('requires exactly the set combination', () => {
    const before = playing(TWO_TRIOS)
    expect(apply(before, 0, layDown(group(before, 'trio', [0, 1, 2])))).toEqual(
      reject('wrongCombination')
    )
  })

  it('rejects an invalid group', () => {
    const before = playing(TWO_TRIOS)
    const move = layDown(group(before, 'trio', [0, 1, 2]), group(before, 'trio', [3, 4, 6]))
    expect(apply(before, 0, move)).toEqual(reject('invalidSeries'))
  })

  it('rejects a second lay down', () => {
    const before = playing(TWO_TRIOS, { hasPlayed: true })
    expect(apply(before, 0, twoTrios(before))).toEqual(reject('alreadyPlayed'))
  })

  it('rejects a card used in two groups', () => {
    const before = playing(TWO_TRIOS)
    const trio = group(before, 'trio', [0, 1, 2])
    expect(apply(before, 0, layDown(trio, trio))).toEqual(reject('cardNotInHand'))
  })

  it('ends the set when no card is left', () => {
    const before = playing(TWO_TRIOS.slice(0, 6))
    const next = play(before, 0, twoTrios(before))
    expect(next.phase).toEqual({ kind: 'setOver' })
    expect(next.players[0].scores).toEqual([0])
  })
})

describe('adding to a series', () => {
  const table = [series(0, 'trio', ['s9', 'h9', 'd9'])]
  const add = (state: GameState, seriesId = 0): Move => ({
    type: 'addToSeries',
    seriesId,
    cardIds: idsOf(state, 0)
  })

  it('requires having played', () => {
    const before = playing(['c9', 'c2'], { table })
    expect(apply(before, 0, add(before))).toEqual(reject('notPlayedYet'))
  })

  it("adds to another player's series", () => {
    const before = playing(['c9', 'c2'], { table, hasPlayed: true })
    const next = play(before, 0, add(before))
    expect(codes(next.table[0].cards)).toEqual(['s9', 'h9', 'd9', 'c9'])
    expect(next.table[0].owner).toBe(1)
    expect(codes(next.players[0].hand)).toEqual(['c2'])
    expect(next.history.at(-1)).toEqual({ seat: 0, type: 'addToSeries', cardCode: 'c9' })
    expect(countCards(next)).toBe(countCards(before))
  })

  it('rejects a card that does not fit, an unknown series and a card not in hand', () => {
    const before = playing(['c2'], { table, hasPlayed: true })
    expect(apply(before, 0, add(before))).toEqual(reject('invalidSeries'))
    expect(apply(before, 0, add(before, 5))).toEqual(reject('noSuchSeries'))
    expect(apply(before, 0, { type: 'addToSeries', seriesId: 0, cardIds: [1000] })).toEqual(
      reject('cardNotInHand')
    )
  })

  it('rejects adding no cards', () => {
    const before = playing(['c9'], { table, hasPlayed: true })
    expect(apply(before, 0, { type: 'addToSeries', seriesId: 0, cardIds: [] })).toEqual(
      reject('invalidSeries')
    )
  })

  it('ends the set when the last card is added', () => {
    const before = playing(['c9'], { table, hasPlayed: true })
    const next = play(before, 0, add(before))
    expect(next.phase).toEqual({ kind: 'setOver' })
    expect(next.players[0].scores).toEqual([0])
  })
})

describe('swapping a joker', () => {
  const straight = series(0, 'straight', ['d5', 'd6', 'bj', 'd8'], [7, 'd'])
  const trio = series(1, 'trio', ['s9', 'h9', 'd9'])
  const table = [straight, trio]
  const swap = (state: GameState, to = 1, jokerEnd?: 'low' | 'high', seriesId = 0): Move => ({
    type: 'swapJoker',
    seriesId,
    cardId: idsOf(state, 0)[0],
    jokerTo: { seriesId: to, jokerEnd }
  })
  const withPlayed = (hand: string[], cards = table) =>
    playing(hand, { table: cards, hasPlayed: true })

  it('puts the card in the joker place and moves the joker', () => {
    const before = withPlayed(['d7', 'c2'])
    const next = play(before, 0, swap(before))
    expect(codes(next.table[0].cards)).toEqual(['d5', 'd6', 'd7', 'd8'])
    expect(next.table[0].joker).toBeNull()
    expect(codes(next.table[1].cards)).toEqual(['s9', 'h9', 'd9', 'bj'])
    expect(next.table[1].joker).toEqual({ cardId: straight.cards[2].id, rank: 9, suit: null })
    expect(codes(next.players[0].hand)).toEqual(['c2'])
    expect(next.history.at(-1)).toEqual({ seat: 0, type: 'swapJoker', cardCode: 'd7' })
    expect(countCards(next)).toBe(countCards(before))
  })

  it('can move the joker to an end of the same straight', () => {
    const before = withPlayed(['d7', 'c2'])
    expect(apply(before, 0, swap(before, 0))).toEqual(reject('jokerEndNeeded'))
    const next = play(before, 0, swap(before, 0, 'low'))
    expect(codes(next.table[0].cards)).toEqual(['bj', 'd5', 'd6', 'd7', 'd8'])
    expect(next.table[0].joker).toEqual({ cardId: straight.cards[2].id, rank: 4, suit: 'd' })
  })

  it('requires having played', () => {
    const before = playing(['d7'], { table })
    expect(apply(before, 0, swap(before))).toEqual(reject('notPlayedYet'))
  })

  it('rejects the wrong card, or a series without a straight joker', () => {
    const before = withPlayed(['h7'])
    expect(apply(before, 0, swap(before))).toEqual(reject('jokerMismatch'))
    expect(apply(before, 0, swap(before, 1, undefined, 1))).toEqual(reject('jokerMismatch'))
    expect(apply(before, 0, swap(before, 1, undefined, 5))).toEqual(reject('noSuchSeries'))
  })

  it('rejects a target that already holds a joker', () => {
    const full = series(1, 'trio', ['s9', 'h9', 'bj'], [9, null])
    const before = withPlayed(['d7'], [straight, full])
    expect(apply(before, 0, swap(before))).toEqual(reject('tooManyJokers'))
  })

  it('ends the set when the last card is swapped in', () => {
    const before = withPlayed(['d7'])
    const next = play(before, 0, swap(before))
    expect(next.phase).toEqual({ kind: 'setOver' })
    expect(next.players[0].scores).toEqual([0])
  })
})

describe('table moves outside the play phase', () => {
  it('are rejected', () => {
    const state = { ...playing(['c9']), phase: { kind: 'draw' as const, buyable: true } }
    const moves: Move[] = [
      layDown(),
      { type: 'addToSeries', seriesId: 0, cardIds: [] },
      { type: 'swapJoker', seriesId: 0, cardId: 0, jokerTo: { seriesId: 0 } }
    ]
    for (const move of moves) expect(apply(state, 0, move)).toEqual(reject('wrongPhase'))
  })
})
