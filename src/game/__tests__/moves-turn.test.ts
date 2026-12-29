import { describe, expect, it } from 'vitest'
import { mulberry32, type Card } from '../cards'
import { applyMove, type Move } from '../moves'
import { handPoints } from '../scoring'
import type { Series } from '../series'
import type { GameState, Phase } from '../state'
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

const HANDS = [
  ['h2', 'h3'],
  ['s1', 'bj'],
  ['d4', 'd5'],
  ['ck', 'c7']
]

function state(
  overrides: Partial<Parameters<typeof stateWith>[0]> = {},
  played: number[] = []
): GameState {
  const built = stateWith({
    hands: HANDS,
    drawPile: ['c2', 'c3', 'c4'],
    discardPile: ['d9', 'h9'],
    current: 2,
    phase: { kind: 'draw', buyable: true },
    ...overrides
  })
  return {
    ...built,
    players: built.players.map((player, seat) => ({ ...player, hasPlayed: played.includes(seat) }))
  }
}

const buying = (order: number[], index = 0): Phase => ({ kind: 'buying', order, index })
const discardFirst = (from: GameState): Move => ({
  type: 'discard',
  cardId: from.players[from.current].hand[0].id
})

describe('rejected moves', () => {
  it('rejects the wrong seat', () => {
    expect(apply(state(), 1, { type: 'drawPile' })).toEqual({ ok: false, reason: 'notYourTurn' })
  })

  it('rejects anyone but the next in the buying order', () => {
    const offered = state({ phase: buying([3, 0, 1]) })
    expect(apply(offered, 2, { type: 'buy' })).toEqual({ ok: false, reason: 'notYourTurn' })
    expect(apply(offered, 0, { type: 'buy' })).toEqual({ ok: false, reason: 'notYourTurn' })
  })

  it('rejects moves that do not fit the phase', () => {
    const wrongPhase = { ok: false, reason: 'wrongPhase' }
    const drawing = state()
    expect(apply(drawing, 2, discardFirst(drawing))).toEqual(wrongPhase)
    expect(apply(drawing, 2, { type: 'buy' })).toEqual(wrongPhase)
    expect(apply(state({ phase: { kind: 'play' } }), 2, { type: 'drawPile' })).toEqual(wrongPhase)
    expect(apply(state({ phase: buying([3]) }), 3, { type: 'takeDiscard' })).toEqual(wrongPhase)
    expect(apply(state({ phase: { kind: 'setOver' } }), 2, { type: 'drawPile' })).toEqual(
      wrongPhase
    )
  })

  it('rejects discarding a card that is not in the hand', () => {
    const playing = state({ phase: { kind: 'play' } })
    const cardId = playing.players[0].hand[0].id
    expect(apply(playing, 2, { type: 'discard', cardId })).toEqual({
      ok: false,
      reason: 'cardNotInHand'
    })
  })
})

describe('drawing', () => {
  it('takes the discard', () => {
    const next = play(state(), 2, { type: 'takeDiscard' })
    expect(codes(next.players[2].hand)).toEqual(['d4', 'd5', 'h9'])
    expect(codes(next.discardPile)).toEqual(['d9'])
    expect(next.phase).toEqual({ kind: 'play' })
    expect(next.history.at(-1)).toEqual({ seat: 2, type: 'takeDiscard', cardCode: 'h9' })
  })

  it('draws from the pile at set start without offering the discard', () => {
    const next = play(state({ phase: { kind: 'draw', buyable: false } }), 2, { type: 'drawPile' })
    expect(next.phase).toEqual({ kind: 'play' })
    expect(codes(next.players[2].hand)).toEqual(['d4', 'd5', 'c4'])
    expect(next.history.at(-1)).toEqual({ seat: 2, type: 'drawPile', cardCode: null })
  })

  it('offers a passed-up discard to the others, the discarder last', () => {
    const next = play(state(), 2, { type: 'drawPile' })
    expect(next.phase).toEqual(buying([3, 0, 1]))
    expect(next.players[2].hand).toHaveLength(2)
    expect(next.drawPile).toHaveLength(3)
    expect(next.history.at(-1)).toEqual({ seat: 2, type: 'drawPile', cardCode: null })
  })

  it('leaves players who have played out of the buying order', () => {
    const next = play(state({}, [0]), 2, { type: 'drawPile' })
    expect(next.phase).toEqual(buying([3, 1]))
  })

  it('draws straight away when nobody can buy', () => {
    const next = play(state({}, [0, 1, 3]), 2, { type: 'drawPile' })
    expect(next.phase).toEqual({ kind: 'play' })
    expect(next.players[2].hand).toHaveLength(3)
  })
})

describe('buying', () => {
  const offered = () => state({ phase: buying([3, 0, 1]) })

  it('gives the buyer the discard and a penalty card, then the current player draws', () => {
    const before = offered()
    const next = play(before, 3, { type: 'buy' })
    expect(codes(next.players[3].hand)).toEqual(['ck', 'c7', 'h9', 'c4'])
    expect(codes(next.players[2].hand)).toEqual(['d4', 'd5', 'c3'])
    expect(codes(next.discardPile)).toEqual(['d9'])
    expect(next.phase).toEqual({ kind: 'play' })
    expect(next.current).toBe(2)
    expect(next.history.at(-1)).toEqual({ seat: 3, type: 'buy', cardCode: 'h9' })
    expect(countCards(next)).toBe(countCards(before))
  })

  it('moves the offer on after a pass', () => {
    const next = play(offered(), 3, { type: 'pass' })
    expect(next.phase).toEqual(buying([3, 0, 1], 1))
    expect(next.history.at(-1)).toEqual({ seat: 3, type: 'pass', cardCode: null })
  })

  it('lets the current player draw once everyone has passed', () => {
    let next = offered()
    for (const seat of [3, 0, 1]) next = play(next, seat, { type: 'pass' })
    expect(next.phase).toEqual({ kind: 'play' })
    expect(codes(next.players[2].hand)).toEqual(['d4', 'd5', 'c4'])
    expect(codes(next.discardPile)).toEqual(['d9', 'h9'])
  })
})

describe('history', () => {
  it('keeps as many actions as there are players, the newest last', () => {
    const discard = { seat: 2, type: 'discard' as const, cardCode: 'h5' }
    const before = {
      ...state({ phase: { kind: 'play' }, current: 3 }),
      history: [{ ...discard, cardCode: 'c2' }, discard, discard, discard]
    }
    const next = play(before, 3, discardFirst(before))
    expect(next.history).toEqual([
      discard,
      discard,
      discard,
      { seat: 3, type: 'discard', cardCode: 'ck' }
    ])
  })
})

describe('discarding', () => {
  it('passes the turn on with the discard buyable', () => {
    const before = state({ phase: { kind: 'play' }, current: 3 })
    const next = play(before, 3, discardFirst(before))
    expect(codes(next.players[3].hand)).toEqual(['c7'])
    expect(codes(next.discardPile)).toEqual(['d9', 'h9', 'ck'])
    expect(next.current).toBe(0)
    expect(next.phase).toEqual({ kind: 'draw', buyable: true })
    expect(next.history.at(-1)).toEqual({ seat: 3, type: 'discard', cardCode: 'ck' })
  })
})

describe('end of set', () => {
  const table: Series[] = [
    {
      id: 0,
      owner: 1,
      kind: 'straight',
      cards: ['h4', 'bj', 'h6', 'h7'].map((code, i) => ({ id: 1000 + i, code })),
      joker: { cardId: 1001, rank: 5, suit: 'h' }
    }
  ]
  const goingOut = (setIndex: number) =>
    state({
      hands: [['h5', 'h3'], ['s1', 'bj'], ['d4'], ['ck', 'c7']],
      phase: { kind: 'play' },
      setIndex,
      table
    })

  it('scores every hand when a player discards their last card', () => {
    const before = goingOut(0)
    const next = play(before, 2, discardFirst(before))
    expect(next.phase).toEqual({ kind: 'setOver' })
    expect(next.players.map((player) => player.scores)).toEqual(
      before.players.map((player, seat) => [seat === 2 ? 0 : handPoints(player.hand, table)])
    )
    expect(next.players[0].scores).toEqual([55])
    expect(next.history.at(-1)).toEqual({ seat: 2, type: 'discard', cardCode: 'd4' })
  })

  it('ends the game after the last set', () => {
    const before = goingOut(6)
    expect(play(before, 2, discardFirst(before)).phase).toEqual({ kind: 'gameOver' })
  })
})

describe('empty draw pile', () => {
  const start: Phase = { kind: 'draw', buyable: false }

  it('reshuffles all discards but the top', () => {
    const before = state({ drawPile: [], discardPile: ['d9', 'd0', 'h9'], phase: start })
    const next = play(before, 2, { type: 'drawPile' })
    expect(codes(next.discardPile)).toEqual(['h9'])
    expect(next.drawPile).toHaveLength(1)
    expect([...codes(next.drawPile), next.players[2].hand[2].code].sort()).toEqual(['d0', 'd9'])
    expect(next.phase).toEqual({ kind: 'play' })
    expect(countCards(next)).toBe(countCards(before))
  })

  const longSet = (reshuffles: number) =>
    state({ drawPile: [], discardPile: ['d9', 'd0', 'h9'], phase: start, reshuffles })

  it('counts a second reshuffle', () => {
    const next = play(longSet(1), 2, { type: 'drawPile' })
    expect(next.phase).toEqual({ kind: 'play' })
    expect(next.reshuffles).toBe(2)
  })

  it('ends the set instead of reshuffling a third time', () => {
    const before = longSet(2)
    const next = play(before, 2, { type: 'drawPile' })
    expect(next.phase).toEqual({ kind: 'setOver' })
    expect(next.players.map((player) => player.scores)).toEqual(
      before.players.map((player) => [handPoints(player.hand, [])])
    )
    expect(codes(next.discardPile)).toEqual(['d9', 'd0', 'h9'])
  })

  it('ends the set when there is nothing to reshuffle', () => {
    const next = play(state({ drawPile: [], discardPile: ['h9'], phase: start }), 2, {
      type: 'drawPile'
    })
    expect(next.phase).toEqual({ kind: 'setOver' })
    expect(codes(next.discardPile)).toEqual(['h9'])
    expect(next.players.every((player) => player.scores.length === 1)).toBe(true)
  })

  it('reshuffles for a penalty card, keeping the card under the bought one', () => {
    const before = state({
      drawPile: [],
      discardPile: ['d9', 'd0', 'dj', 'h9'],
      phase: buying([3])
    })
    const next = play(before, 3, { type: 'buy' })
    expect(next.players[3].hand).toHaveLength(4)
    expect(next.players[2].hand).toHaveLength(3)
    expect(codes(next.discardPile)).toEqual(['dj'])
    expect(next.drawPile).toHaveLength(0)
    expect(countCards(next)).toBe(countCards(before))
  })

  it('ends the set when a buyer cannot be given a penalty card', () => {
    const before = state({ drawPile: [], discardPile: ['h9'], phase: buying([3]) })
    const next = play(before, 3, { type: 'buy' })
    expect(next.phase).toEqual({ kind: 'setOver' })
    expect(codes(next.players[3].hand)).toEqual(['ck', 'c7', 'h9'])
  })

  it('ends the set when the buyer gets the last card and the current player none', () => {
    const before = state({ drawPile: ['c2'], discardPile: ['h9'], phase: buying([3]) })
    const next = play(before, 3, { type: 'buy' })
    expect(next.phase).toEqual({ kind: 'setOver' })
    expect(codes(next.players[3].hand)).toEqual(['ck', 'c7', 'h9', 'c2'])
  })
})
