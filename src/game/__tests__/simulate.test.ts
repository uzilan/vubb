import { describe, expect, it } from 'vitest'
import { chooseMove } from '../ai'
import { mulberry32 } from '../cards'
import { applyMove } from '../moves'
import { actor, decksFor, newGame, startNextSet, viewFor, type GameState } from '../state'
import { countCards } from './helpers'

const idsOf = (state: GameState) =>
  [
    ...state.players.flatMap((player) => player.hand),
    ...state.drawPile,
    ...state.discardPile,
    ...state.table.flatMap((series) => series.cards)
  ].map((card) => card.id)

describe('a game between computer players', () => {
  // 5113 and 9336 reach a table that no card fits, so only the reshuffle limit ends the set.
  const seeds = [...Array.from({ length: 20 }, (_, i) => i + 1), 5113, 9336]

  const NAMES = ['You', 'Anna', 'Bo', 'Cleo', 'Dag', 'Eva', 'Finn', 'Greta']
  const games = [
    ...seeds.map((seed) => [4, seed]),
    ...[3, 5, 6, 7, 8].flatMap((players) => [1, 2, 3].map((seed) => [players, seed]))
  ]

  it.each(games)('finishes with %i players, seed %i', (playerCount, seed) => {
    const rng = mulberry32(seed)
    let state = newGame(NAMES.slice(0, playerCount), rng)
    const total = decksFor(playerCount) * 54
    let moves = 0
    for (; state.phase.kind !== 'gameOver' && moves < 20_000; moves++) {
      if (state.phase.kind === 'setOver') {
        state = startNextSet(state, rng)
      } else {
        const seat = actor(state)!
        const move = chooseMove(viewFor(state, seat))
        const result = applyMove(state, seat, move, rng)
        if (!result.ok) throw new Error(`move ${moves}: ${result.reason} ${JSON.stringify(move)}`)
        state = result.state
      }
      // Plain checks: an expect per move would dominate the run time.
      if (countCards(state) !== total || new Set(idsOf(state)).size !== total)
        throw new Error(`move ${moves}: cards lost or duplicated`)
    }
    expect(state.phase.kind).toBe('gameOver')
    for (const { scores } of state.players) {
      expect(scores).toHaveLength(7)
      expect(scores.every((score) => score % 5 === 0)).toBe(true)
    }
  })
})
