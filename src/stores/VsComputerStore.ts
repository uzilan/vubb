import { defineStore } from 'pinia'
import { chooseMove } from '@/game/ai'
import { applyMove, type Move } from '@/game/moves'
import type { Reason } from '@/game/series'
import { actor, newGame, startNextSet, viewFor, type GameState } from '@/game/state'

export type SortMode = 'suit' | 'rank' | 'custom'

const COMPUTER_NAMES = ['Anna', 'Bo', 'Cleo', 'Dag', 'Eva', 'Finn', 'Greta']
const COMPUTER_DELAY = 700

/** The pending computer move. Kept out of the state, which is persisted. */
let timer: ReturnType<typeof setTimeout> | undefined

function cancelTimer() {
  clearTimeout(timer)
  timer = undefined
}

/** A move that is always legal, for when the computer's own choice is rejected. */
function fallbackMove({ phase, players }: GameState, seat: number): Move {
  if (phase.kind === 'buying') return { type: 'pass' }
  if (phase.kind === 'draw') return { type: 'drawPile' }
  return { type: 'discard', cardId: players[seat].hand[0].id }
}

export const useVsComputerStore = defineStore('vsComputerStore', {
  state: () => ({
    game: null as GameState | null,
    error: null as Reason | null,
    /** The deal is being shown; nobody moves until it is over. Not persisted. */
    dealing: false,
    sortMode: 'suit' as SortMode,
    /** Card ids. */
    customOrder: [] as number[]
  }),
  actions: {
    setSort(mode: SortMode) {
      this.sortMode = mode
    },
    setCustomOrder(ids: number[]) {
      this.customOrder = ids
    },
    /** A custom order only makes sense for the cards it was made for. */
    resetOrder() {
      this.customOrder = []
      if (this.sortMode === 'custom') this.sortMode = 'suit'
    },
    /** 2–7 computer players. */
    start(humanName: string, computers = 3) {
      cancelTimer()
      this.game = newGame([humanName, ...COMPUTER_NAMES.slice(0, computers)], Math.random)
      this.error = null
      this.resetOrder()
      this.dealing = true
    },
    /** The deal has been shown: play begins. */
    dealt() {
      this.dealing = false
      this.resume()
    },
    play(move: Move) {
      if (!this.game) return
      const result = applyMove(this.game, 0, move, Math.random)
      if (result.ok) {
        this.game = result.state
        this.error = null
      } else {
        this.error = result.reason
      }
      this.resume()
    },
    nextSet() {
      if (this.game?.phase.kind !== 'setOver') return
      this.game = startNextSet(this.game, Math.random)
      this.error = null
      this.resetOrder()
      this.dealing = true
    },
    quit() {
      cancelTimer()
      this.game = null
      this.error = null
      this.dealing = false
    },
    /** Schedules the next computer move, if it is a computer's turn and none is pending. */
    resume() {
      if (timer !== undefined || this.dealing || !this.game || !actor(this.game)) return
      timer = setTimeout(() => {
        timer = undefined
        this.computerMove()
        this.resume()
      }, COMPUTER_DELAY)
    },
    computerMove() {
      const game = this.game!
      const seat = actor(game)!
      const move = chooseMove(viewFor(game, seat))
      let result = applyMove(game, seat, move, Math.random)
      if (!result.ok) {
        console.error(`Computer move rejected: ${result.reason}`, move)
        result = applyMove(game, seat, fallbackMove(game, seat), Math.random)
      }
      if (result.ok) this.game = result.state
    }
  },

  persist: { pick: ['game', 'sortMode', 'customOrder'] }
})
