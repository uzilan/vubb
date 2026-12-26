import { shuffle, type Card, type Rng } from './cards'
import { handPoints } from './scoring'
import type { JokerEnd, Reason } from './series'
import { actor, SETS, type GameState, type LastAction, type PlayerState } from './state'

export interface LayDownGroup {
  kind: 'trio' | 'straight'
  cardIds: number[]
  jokerEnd?: JokerEnd
}

export type Move =
  | { type: 'takeDiscard' }
  | { type: 'drawPile' }
  | { type: 'buy' }
  | { type: 'pass' }
  | { type: 'layDown'; groups: LayDownGroup[] }
  | { type: 'addToSeries'; seriesId: number; cardIds: number[]; jokerEnd?: JokerEnd }
  | {
      type: 'swapJoker'
      seriesId: number
      cardId: number
      jokerTo: { seriesId: number; jokerEnd?: JokerEnd }
    }
  | { type: 'discard'; cardId: number }

export type MoveResult = { ok: true; state: GameState } | { ok: false; reason: Reason }

const ok = (state: GameState): MoveResult => ({ ok: true, state })
const fail = (reason: Reason): MoveResult => ({ ok: false, reason })

function acted(
  state: GameState,
  seat: number,
  type: LastAction['type'],
  cardCode: string | null = null
): GameState {
  return { ...state, lastAction: { seat, type, cardCode } }
}

function updatePlayer(state: GameState, seat: number, changes: Partial<PlayerState>): GameState {
  const players = state.players.map((player, i) =>
    i === seat ? { ...player, ...changes } : player
  )
  return { ...state, players }
}

const give = (state: GameState, seat: number, card: Card): GameState =>
  updatePlayer(state, seat, { hand: [...state.players[seat].hand, card] })

function endSet(state: GameState): GameState {
  return {
    ...state,
    players: state.players.map((player) => ({
      ...player,
      scores: [...player.scores, handPoints(player.hand, state.table)]
    })),
    phase: { kind: state.setIndex === SETS.length - 1 ? 'gameOver' : 'setOver' }
  }
}

/** Gives `seat` the top of the draw pile, reshuffling if needed; null when no card is left. */
function drawOne(state: GameState, seat: number, rng: Rng): GameState | null {
  let { drawPile, discardPile } = state
  if (!drawPile.length) {
    drawPile = shuffle(discardPile.slice(0, -1), rng)
    discardPile = discardPile.slice(-1)
  }
  const card = drawPile.at(-1)
  if (!card) return null
  return give({ ...state, drawPile: drawPile.slice(0, -1), discardPile }, seat, card)
}

/** The current player's draw from the pile. */
function drawForTurn(state: GameState, rng: Rng): GameState {
  const drawn = drawOne(state, state.current, rng)
  return drawn ? { ...drawn, phase: { kind: 'play' } } : endSet(state)
}

/** The seats that may buy a discard the current player passed up, the discarder last. */
function buyers({ players, current }: GameState): number[] {
  return players
    .slice(1)
    .map((_, i) => (current + i + 1) % players.length)
    .filter((seat) => !players[seat].hasPlayed)
}

export function applyMove(state: GameState, seat: number, move: Move, rng: Rng): MoveResult {
  const { phase, discardPile } = state
  const turn = actor(state)
  if (turn === null) return fail('wrongPhase')
  if (seat !== turn) return fail('notYourTurn')

  switch (move.type) {
    case 'takeDiscard': {
      if (phase.kind !== 'draw') return fail('wrongPhase')
      const card = discardPile.at(-1)!
      const next = give({ ...state, discardPile: discardPile.slice(0, -1) }, seat, card)
      return ok({ ...acted(next, seat, move.type, card.code), phase: { kind: 'play' } })
    }
    case 'drawPile': {
      if (phase.kind !== 'draw') return fail('wrongPhase')
      const next = acted(state, seat, move.type)
      const order = phase.buyable ? buyers(state) : []
      if (!order.length) return ok(drawForTurn(next, rng))
      return ok({ ...next, phase: { kind: 'buying', order, index: 0 } })
    }
    case 'buy': {
      if (phase.kind !== 'buying') return fail('wrongPhase')
      const card = discardPile.at(-1)!
      const bought = give(
        acted({ ...state, discardPile: discardPile.slice(0, -1) }, seat, move.type, card.code),
        seat,
        card
      )
      const paid = drawOne(bought, seat, rng)
      return ok(paid ? drawForTurn(paid, rng) : endSet(bought))
    }
    case 'pass': {
      if (phase.kind !== 'buying') return fail('wrongPhase')
      const next = acted(state, seat, move.type)
      const index = phase.index + 1
      if (index === phase.order.length) return ok(drawForTurn(next, rng))
      return ok({ ...next, phase: { ...phase, index } })
    }
    case 'discard': {
      if (phase.kind !== 'play') return fail('wrongPhase')
      const { hand } = state.players[seat]
      const card = hand.find(({ id }) => id === move.cardId)
      if (!card) return fail('cardNotInHand')
      const rest = hand.filter((other) => other !== card)
      const next = updatePlayer(
        acted({ ...state, discardPile: [...discardPile, card] }, seat, move.type, card.code),
        seat,
        { hand: rest }
      )
      if (!rest.length) return ok(endSet(next))
      return ok({
        ...next,
        current: (seat + 1) % state.players.length,
        phase: { kind: 'draw', buyable: true }
      })
    }
    default:
      return fail('wrongPhase')
  }
}
