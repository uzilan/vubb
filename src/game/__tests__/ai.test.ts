import { describe, expect, it } from 'vitest'
import { chooseMove } from '../ai'
import { mulberry32 } from '../cards'
import { applyMove } from '../moves'
import type { Series } from '../series'
import { viewFor, type GameState, type Phase } from '../state'
import { stateWith } from './helpers'

const draw: Phase = { kind: 'draw', buyable: false }
const play: Phase = { kind: 'play' }

/** Table cards get ids from 1000 up. */
function straight(id: number, owner: number, codes: string[], joker: Series['joker'] = null) {
  const cards = codes.map((code, i) => ({ id: 1000 + id * 20 + i, code }))
  return { id, owner, kind: 'straight' as const, cards, joker }
}

function table(hand: string[], options: { phase?: Phase; top?: string; series?: Series[] } = {}) {
  return stateWith({
    hands: [hand, ['c2'], ['c3'], ['c4']],
    drawPile: ['d2'],
    discardPile: [options.top ?? 'ck'],
    current: 0,
    phase: options.phase ?? play,
    table: options.series
  })
}

const played = (state: GameState): GameState => {
  state.players[0].hasPlayed = true
  return state
}

/** The chosen move, checked to be legal. */
function moveFor(state: GameState) {
  const move = chooseMove(viewFor(state, 0))
  expect(applyMove(state, 0, move, mulberry32(1))).toMatchObject({ ok: true })
  return move
}

const idOf = (state: GameState, code: string) =>
  state.players[0].hand.find((card) => card.code === code)!.id

describe('chooseMove', () => {
  const hand = ['s9', 'h9', 'c2', 'd5', 'hk']

  it('takes a useful discard', () => {
    const state = table(hand, { phase: draw, top: 'd9' })
    expect(moveFor(state)).toEqual({ type: 'takeDiscard' })
  })

  it('draws from the pile when the discard is unrelated', () => {
    const state = table(hand, { phase: draw, top: 'ck' })
    state.players[0].hand = state.players[0].hand.filter((card) => card.code !== 'hk')
    expect(moveFor(state)).toEqual({ type: 'drawPile' })
  })

  it('lays down when it can', () => {
    const state = table(['s9', 'h9', 'd9', 'c5', 'h5', 'd5', 'ck', 'h2'])
    expect(moveFor(state).type).toBe('layDown')
  })

  it('swaps a matching card for a joker on the table', () => {
    const series = straight(0, 1, ['d5', 'd6', 'bj', 'd8'], { cardId: 1002, rank: 7, suit: 'd' })
    const state = played(table(['d7', 'ck'], { series: [series] }))
    expect(moveFor(state)).toMatchObject({
      type: 'swapJoker',
      seriesId: 0,
      cardId: idOf(state, 'd7'),
      jokerTo: { seriesId: 0 }
    })
  })

  it('moves a swapped joker to its own series first', () => {
    const other = straight(0, 1, ['d5', 'd6', 'bj', 'd8'], { cardId: 1002, rank: 7, suit: 'd' })
    const own = straight(1, 0, ['s3', 's4', 's5', 's6'])
    const state = played(table(['d7', 'ck'], { series: [other, own] }))
    expect(moveFor(state)).toMatchObject({ type: 'swapJoker', jokerTo: { seriesId: 1 } })
  })

  it('adds a fitting card to a series', () => {
    const series = straight(0, 1, ['d5', 'd6', 'd7', 'd8'])
    const state = played(table(['d9', 'ck'], { series: [series] }))
    expect(moveFor(state)).toEqual({
      type: 'addToSeries',
      seriesId: 0,
      cardIds: [idOf(state, 'd9')]
    })
  })

  it('names the end when adding a joker to an open straight', () => {
    const series = straight(0, 1, ['d5', 'd6', 'd7', 'd8'])
    const state = played(table(['bj', 'ck'], { series: [series] }))
    expect(moveFor(state)).toMatchObject({ type: 'addToSeries', jokerEnd: 'low' })
  })

  it('discards the more expensive of two isolated cards', () => {
    const state = table(['d3', 'ck', 's7', 'h7'])
    expect(moveFor(state)).toEqual({ type: 'discard', cardId: idOf(state, 'ck') })
  })

  it('never discards a joker while it holds other cards', () => {
    const state = table(['bj', 's7'])
    expect(moveFor(state)).toEqual({ type: 'discard', cardId: idOf(state, 's7') })
  })

  it('leaves a discard it would only throw away again', () => {
    const state = table(['h3', 'h4', 'h5', 's3', 's4', 's5', 'c3'], { phase: draw, top: 'c1' })
    state.setIndex = 6
    expect(moveFor(state)).toEqual({ type: 'drawPile' })
  })

  it('does not hoard more pairs than the set needs trios', () => {
    const state = table(['s4', 'h4', 'd4', 'ck', 'dk', 's8'])
    state.setIndex = 5
    expect(moveFor(state)).toEqual({ type: 'discard', cardId: idOf(state, 'ck') })
  })

  it('leaves a joker that fits nowhere once it has played', () => {
    const state = played(table(['d3', 's7'], { phase: draw, top: 'bj' }))
    expect(moveFor(state)).toEqual({ type: 'drawPile' })
  })

  const buying: Phase = { kind: 'buying', order: [0], index: 0 }

  it('buys a useful card', () => {
    const state = table(hand, { phase: buying, top: 'd9' })
    state.current = 1
    expect(moveFor(state)).toEqual({ type: 'buy' })
  })

  it('passes once it has played', () => {
    const state = played(table(hand, { phase: buying, top: 'd9' }))
    state.current = 1
    expect(moveFor(state)).toEqual({ type: 'pass' })
  })

  it('passes with a full hand', () => {
    const full = [...hand, 'c4', 'c6', 'c8', 'h3', 's4', 'd7', 's2', 'hj', 'sq']
    const state = table(full, { phase: buying, top: 'd9' })
    state.current = 1
    expect(moveFor(state)).toEqual({ type: 'pass' })
  })
})
