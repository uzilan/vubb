import { rankOf, shuffle, suitOf, type Card, type Rng } from './cards'
import { handPoints } from './scoring'
import {
  checkStraight,
  checkTrio,
  extendSeries,
  type JokerEnd,
  type Reason,
  type Series
} from './series'
import { actor, SETS, type Action, type GameState, type PlayerState } from './state'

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
  type: Action['type'],
  cardCode: string | null = null
): GameState {
  // a game saved by an older version has no history
  const history = [...(state.history ?? []), { seat, type, cardCode }]
  return { ...state, history: history.slice(-state.players.length) }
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

/** A set in which no hand can shrink any more would otherwise never end. */
const MAX_RESHUFFLES = 2

/**
 * Gives `seat` the top of the draw pile, reshuffling if needed; null when no card is left or the
 * reshuffles are used up.
 */
function drawOne(state: GameState, seat: number, rng: Rng): GameState | null {
  let { drawPile, discardPile, reshuffles } = state
  if (!drawPile.length) {
    if (reshuffles === MAX_RESHUFFLES) return null
    reshuffles++
    drawPile = shuffle(discardPile.slice(0, -1), rng)
    discardPile = discardPile.slice(-1)
  }
  const card = drawPile.at(-1)
  if (!card) return null
  return give({ ...state, drawPile: drawPile.slice(0, -1), discardPile, reshuffles }, seat, card)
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

/** Splits the hand into the cards with these ids and the rest; null if an id is missing or twice. */
function takeCards(hand: Card[], ids: number[]): { taken: Card[]; rest: Card[] } | null {
  const taken = ids.flatMap((id) => hand.filter((card) => card.id === id))
  if (taken.length !== ids.length || new Set(ids).size !== ids.length) return null
  return { taken, rest: hand.filter((card) => !taken.includes(card)) }
}

const replaceSeries = (table: Series[], changed: Series): Series[] =>
  table.map((series) => (series.id === changed.id ? changed : series))

/** Going out on the table needs no discard. */
const endIfOut = (state: GameState, seat: number): MoveResult =>
  ok(state.players[seat].hand.length ? state : endSet(state))

function layDown(state: GameState, seat: number, groups: LayDownGroup[]): MoveResult {
  const player = state.players[seat]
  if (player.hasPlayed) return fail('alreadyPlayed')
  const { trios, straights } = SETS[state.setIndex]
  const count = (kind: Series['kind']) => groups.filter((group) => group.kind === kind).length
  if (count('trio') !== trios || count('straight') !== straights) return fail('wrongCombination')
  const picked = takeCards(
    player.hand,
    groups.flatMap((group) => group.cardIds)
  )
  if (!picked) return fail('cardNotInHand')

  const laid: Series[] = []
  for (const { kind, cardIds, jokerEnd } of groups) {
    const cards = cardIds.map((id) => picked.taken.find((card) => card.id === id)!)
    const result = kind === 'trio' ? checkTrio(cards) : checkStraight(cards, jokerEnd)
    if (!result.ok) return fail(result.reason)
    const id = state.nextSeriesId + laid.length
    laid.push({ id, owner: seat, kind, cards: result.cards, joker: result.joker })
  }
  const next = updatePlayer(acted(state, seat, 'layDown'), seat, {
    hand: picked.rest,
    hasPlayed: true
  })
  return endIfOut(
    { ...next, table: [...state.table, ...laid], nextSeriesId: state.nextSeriesId + laid.length },
    seat
  )
}

function addToSeries(
  state: GameState,
  seat: number,
  move: Extract<Move, { type: 'addToSeries' }>
): MoveResult {
  const player = state.players[seat]
  if (!player.hasPlayed) return fail('notPlayedYet')
  const series = state.table.find(({ id }) => id === move.seriesId)
  if (!series) return fail('noSuchSeries')
  // A move that changes nothing could be repeated forever.
  if (!move.cardIds.length) return fail('invalidSeries')
  const picked = takeCards(player.hand, move.cardIds)
  if (!picked) return fail('cardNotInHand')
  const result = extendSeries(series, picked.taken, move.jokerEnd)
  if (!result.ok) return fail(result.reason)

  const table = replaceSeries(state.table, {
    ...series,
    cards: result.cards,
    joker: result.joker
  })
  const next = acted({ ...state, table }, seat, move.type, picked.taken[0].code)
  return endIfOut(updatePlayer(next, seat, { hand: picked.rest }), seat)
}

function swapJoker(
  state: GameState,
  seat: number,
  move: Extract<Move, { type: 'swapJoker' }>
): MoveResult {
  const player = state.players[seat]
  if (!player.hasPlayed) return fail('notPlayedYet')
  const source = state.table.find(({ id }) => id === move.seriesId)
  if (!source) return fail('noSuchSeries')
  const picked = takeCards(player.hand, [move.cardId])
  if (!picked) return fail('cardNotInHand')
  const [card] = picked.taken
  const { kind, joker } = source
  if (
    kind !== 'straight' ||
    !joker ||
    rankOf(card.code) !== joker.rank ||
    suitOf(card.code) !== joker.suit
  )
    return fail('jokerMismatch')

  const freed = source.cards.find(({ id }) => id === joker.cardId)!
  const swapped = replaceSeries(state.table, {
    ...source,
    cards: source.cards.map((other) => (other === freed ? card : other)),
    joker: null
  })
  // Looked up after the swap, so the joker can go back into the straight it came from.
  const target = swapped.find(({ id }) => id === move.jokerTo.seriesId)
  if (!target) return fail('noSuchSeries')
  const result = extendSeries(target, [freed], move.jokerTo.jokerEnd)
  if (!result.ok) return fail(result.reason)

  const table = replaceSeries(swapped, { ...target, cards: result.cards, joker: result.joker })
  const next = acted({ ...state, table }, seat, move.type, card.code)
  return endIfOut(updatePlayer(next, seat, { hand: picked.rest }), seat)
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
    case 'layDown':
      if (phase.kind !== 'play') return fail('wrongPhase')
      return layDown(state, seat, move.groups)
    case 'addToSeries':
      if (phase.kind !== 'play') return fail('wrongPhase')
      return addToSeries(state, seat, move)
    case 'swapJoker':
      if (phase.kind !== 'play') return fail('wrongPhase')
      return swapJoker(state, seat, move)
  }
}
