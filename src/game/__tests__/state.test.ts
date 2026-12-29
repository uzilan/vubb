import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../cards'
import {
  actor,
  dealSet,
  decksFor,
  newGame,
  SETS,
  startNextSet,
  viewFor,
  type GameState
} from '../state'
import { countCards } from './helpers'

const NAMES = ['You', 'Anna', 'Bo', 'Cleo']
const game = () => newGame(NAMES, mulberry32(1))

/** A finished set 0 with leftovers that the next deal has to clear. */
function finished(): GameState {
  const state = game()
  return {
    ...state,
    players: state.players.map((player) => ({ ...player, hasPlayed: true, scores: [5] })),
    table: [{ id: 0, owner: 0, kind: 'trio', cards: [], joker: null }],
    phase: { kind: 'setOver' },
    history: [{ seat: 0, type: 'discard', cardCode: 'h5' }]
  }
}

describe('SETS', () => {
  it('lists dealt cards, trios and straights per set', () => {
    expect(SETS.map(({ dealt, trios, straights }) => [dealt, trios, straights])).toEqual([
      [7, 2, 0],
      [8, 1, 1],
      [9, 0, 2],
      [10, 3, 0],
      [10, 2, 1],
      [10, 1, 2],
      [10, 0, 3]
    ])
  })
})

describe('decksFor', () => {
  it('uses two decks for 3–4 players, three for 5–6 and four for 7–8', () => {
    expect([3, 4, 5, 6, 7, 8].map(decksFor)).toEqual([2, 2, 3, 3, 4, 4])
  })
})

describe('newGame', () => {
  it('deals from four decks to eight players', () => {
    const state = newGame(['You', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], mulberry32(1))
    expect(state.players.map((player) => player.hand.length)).toEqual(Array(8).fill(7))
    expect(countCards(state)).toBe(216)
    expect(state.drawPile).toHaveLength(216 - 56 - 1)
  })

  it('deals from three decks to five players', () => {
    expect(countCards(newGame(['You', 'A', 'B', 'C', 'D'], mulberry32(1)))).toBe(162)
  })

  it('deals the first set', () => {
    const state = game()
    expect(state.players.map((player) => player.hand.length)).toEqual([7, 7, 7, 7])
    expect(state.discardPile).toHaveLength(1)
    expect(state.drawPile).toHaveLength(79)
    expect(countCards(state)).toBe(108)
    expect(state.phase).toEqual({ kind: 'draw', buyable: false })
    expect(state.setIndex).toBe(0)
    expect(state.current).toBe((state.dealer + 1) % 4)
  })

  it('makes only the first name human', () => {
    const state = game()
    expect(state.players.map((player) => player.name)).toEqual(NAMES)
    expect(state.players.map((player) => player.isHuman)).toEqual([true, false, false, false])
  })

  it('picks the dealer with the rng', () => {
    expect(newGame(NAMES, () => 0).dealer).toBe(0)
    expect(newGame(NAMES, () => 0.99).dealer).toBe(3)
  })

  it('is plain JSON data', () => {
    const state = game()
    expect(JSON.parse(JSON.stringify(state))).toStrictEqual(state)
  })
})

describe('startNextSet', () => {
  it('moves to the next set and dealer, and resets the table but not the history', () => {
    const before = { ...finished(), reshuffles: 2 }
    const state = startNextSet(before, mulberry32(2))
    expect(state.setIndex).toBe(1)
    expect(state.dealer).toBe((before.dealer + 1) % 4)
    expect(state.current).toBe((state.dealer + 1) % 4)
    expect(state.players.map((player) => player.hand.length)).toEqual([8, 8, 8, 8])
    expect(state.players.map((player) => player.hasPlayed)).toEqual([false, false, false, false])
    expect(state.players.map((player) => player.scores)).toEqual([[5], [5], [5], [5]])
    expect(state.table).toEqual([])
    expect(state.reshuffles).toBe(0)
    expect(state.history).toEqual([{ seat: 0, type: 'discard', cardCode: 'h5' }])
    expect(state.phase).toEqual({ kind: 'draw', buyable: false })
    expect(countCards(state)).toBe(108)
  })

  it('leaves the given state untouched', () => {
    const before = finished()
    const copy = structuredClone(before)
    startNextSet(before, mulberry32(2))
    dealSet(before, mulberry32(2))
    expect(before).toEqual(copy)
  })

  it('throws unless the set is over', () => {
    expect(() => startNextSet(game(), mulberry32(2))).toThrow()
  })
})

describe('actor', () => {
  it('is the seat whose decision it is', () => {
    const state = game()
    expect(actor(state)).toBe(state.current)
    expect(actor({ ...state, phase: { kind: 'play' } })).toBe(state.current)
    expect(actor({ ...state, phase: { kind: 'buying', order: [3, 2], index: 1 } })).toBe(2)
    expect(actor({ ...state, phase: { kind: 'setOver' } })).toBeNull()
    expect(actor({ ...state, phase: { kind: 'gameOver' } })).toBeNull()
  })
})

describe('viewFor', () => {
  it("shows the seat's own hand and public information", () => {
    const state = game()
    const view = viewFor(state, 2)
    expect(view.seat).toBe(2)
    expect(view.hand).toEqual(state.players[2].hand)
    expect(view.setRule).toEqual(SETS[0])
    expect(view.players[1]).toEqual({ name: 'Anna', hasPlayed: false, handCount: 7, scores: [] })
    expect(view.discardTop).toEqual(state.discardPile[0])
    expect(view.drawPileCount).toBe(79)
  })

  it('hides other hands and the draw pile', () => {
    const state = game()
    const view = viewFor(state, 2)
    for (const player of view.players) expect(player).not.toHaveProperty('hand')

    const json = JSON.stringify(view)
    const hidden = [
      ...state.drawPile,
      ...state.players.filter((_, seat) => seat !== 2).flatMap((player) => player.hand)
    ]
    for (const { id } of hidden) expect(json).not.toContain(`"id":${id},`)
  })
})
