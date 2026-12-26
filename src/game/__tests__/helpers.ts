import type { GameState } from '../state'

export function countCards(state: GameState): number {
  return [
    ...state.players.map((player) => player.hand),
    state.drawPile,
    state.discardPile,
    ...state.table.map((series) => series.cards)
  ].reduce((total, cards) => total + cards.length, 0)
}
