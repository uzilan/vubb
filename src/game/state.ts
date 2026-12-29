import { buildDeck, shuffle, type Card, type Rng } from './cards'
import type { Series } from './series'

export interface SetRule {
  dealt: number
  trios: number
  straights: number
}

export const SETS: SetRule[] = [
  { dealt: 7, trios: 2, straights: 0 },
  { dealt: 8, trios: 1, straights: 1 },
  { dealt: 9, trios: 0, straights: 2 },
  { dealt: 10, trios: 3, straights: 0 },
  { dealt: 10, trios: 2, straights: 1 },
  { dealt: 10, trios: 1, straights: 2 },
  { dealt: 10, trios: 0, straights: 3 }
]

export interface PlayerState {
  name: string
  isHuman: boolean
  hand: Card[]
  hasPlayed: boolean
  scores: number[]
}

export type Phase =
  | { kind: 'draw'; buyable: boolean }
  | { kind: 'buying'; order: number[]; index: number }
  | { kind: 'play' }
  | { kind: 'setOver' }
  | { kind: 'gameOver' }

export interface Action {
  seat: number
  type:
    | 'takeDiscard'
    | 'drawPile'
    | 'buy'
    | 'pass'
    | 'layDown'
    | 'addToSeries'
    | 'swapJoker'
    | 'discard'
  cardCode: string | null
}

/** Plain JSON data, so it can be persisted. */
export interface GameState {
  players: PlayerState[]
  setIndex: number
  dealer: number
  current: number
  /** The last element is the next card drawn. */
  drawPile: Card[]
  /** How often the discards have been made into a new draw pile this set. */
  reshuffles: number
  /** The last element is the top card. */
  discardPile: Card[]
  table: Series[]
  nextSeriesId: number
  phase: Phase
  /** The latest actions of the set, as many as there are players, the newest last. */
  history: Action[]
}

/** What one seat is allowed to see. */
export interface PlayerView {
  seat: number
  hand: Card[]
  setRule: SetRule
  players: { name: string; hasPlayed: boolean; handCount: number; scores: number[] }[]
  current: number
  discardTop: Card | null
  drawPileCount: number
  table: Series[]
  phase: Phase
}

/** Two decks for 3–4 players, three for 5–6, four for 7–8. */
export function decksFor(playerCount: number): number {
  return Math.ceil(playerCount / 2)
}

export function dealSet(state: GameState, rng: Rng): GameState {
  const deck = shuffle(buildDeck(decksFor(state.players.length)), rng)
  const { dealt } = SETS[state.setIndex]
  const players = state.players.map((player) => ({
    ...player,
    hand: deck.splice(-dealt),
    hasPlayed: false
  }))
  const discardPile = deck.splice(-1)
  return {
    ...state,
    players,
    current: (state.dealer + 1) % players.length,
    drawPile: deck,
    reshuffles: 0,
    discardPile,
    table: [],
    phase: { kind: 'draw', buyable: false },
    history: []
  }
}

/** `names[0]` is the human. */
export function newGame(names: string[], rng: Rng): GameState {
  const dealer = Math.floor(rng() * names.length)
  return dealSet(
    {
      players: names.map((name, seat) => ({
        name,
        isHuman: seat === 0,
        hand: [],
        hasPlayed: false,
        scores: []
      })),
      setIndex: 0,
      dealer,
      current: 0,
      drawPile: [],
      reshuffles: 0,
      discardPile: [],
      table: [],
      nextSeriesId: 0,
      phase: { kind: 'draw', buyable: false },
      history: []
    },
    rng
  )
}

export function startNextSet(state: GameState, rng: Rng): GameState {
  if (state.phase.kind !== 'setOver') throw new Error('The set is not over')
  const dealer = (state.dealer + 1) % state.players.length
  return dealSet({ ...state, setIndex: state.setIndex + 1, dealer }, rng)
}

/** The seat whose decision it is. */
export function actor({ phase, current }: GameState): number | null {
  if (phase.kind === 'buying') return phase.order[phase.index]
  return phase.kind === 'draw' || phase.kind === 'play' ? current : null
}

export function viewFor(state: GameState, seat: number): PlayerView {
  return {
    seat,
    hand: state.players[seat].hand,
    setRule: SETS[state.setIndex],
    players: state.players.map(({ name, hasPlayed, hand, scores }) => ({
      name,
      hasPlayed,
      handCount: hand.length,
      scores
    })),
    current: state.current,
    discardTop: state.discardPile.at(-1) ?? null,
    drawPileCount: state.drawPile.length,
    table: state.table,
    phase: state.phase
  }
}
