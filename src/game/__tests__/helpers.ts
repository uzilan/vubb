import type { Card } from '../cards'
import type { Series } from '../series'
import type { GameState, Phase } from '../state'

export function countCards(state: GameState): number {
  return [
    ...state.players.map((player) => player.hand),
    state.drawPile,
    state.discardPile,
    ...state.table.map((series) => series.cards)
  ].reduce((total, cards) => total + cards.length, 0)
}

interface StateOptions {
  hands: string[][]
  drawPile: string[]
  discardPile: string[]
  current: number
  phase: Phase
  setIndex?: number
  reshuffles?: number
  /** Give table cards ids from 1000 up, so they can't clash with the generated ones. */
  table?: Series[]
}

/** A fixed state built from card codes. Piles are listed bottom to top, as in GameState. */
export function stateWith(options: StateOptions): GameState {
  const { hands, drawPile, discardPile, current, phase, setIndex = 0, table = [] } = options
  const { reshuffles = 0 } = options
  let id = 0
  const cards = (codes: string[]): Card[] => codes.map((code) => ({ id: id++, code }))
  return {
    players: hands.map((hand, seat) => ({
      name: ['You', 'Anna', 'Bo', 'Cleo'][seat],
      isHuman: seat === 0,
      hand: cards(hand),
      hasPlayed: false,
      scores: []
    })),
    setIndex,
    dealer: 0,
    current,
    drawPile: cards(drawPile),
    reshuffles,
    discardPile: cards(discardPile),
    table,
    nextSeriesId: table.length,
    phase,
    lastAction: null
  }
}
