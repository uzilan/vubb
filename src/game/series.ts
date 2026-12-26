import { isJoker, rankOf, suitOf, type Card, type Suit } from './cards'

export type JokerEnd = 'low' | 'high'

export interface JokerSlot {
  cardId: number
  /** 1–13; an ace-high joker stores 1. */
  rank: number
  /** null in a trio. */
  suit: Suit | null
}

export interface Series {
  id: number
  owner: number
  kind: 'trio' | 'straight'
  /** Straights are ordered low to high, with the joker in its position. */
  cards: Card[]
  joker: JokerSlot | null
}

export type Reason =
  | 'invalidSeries'
  | 'tooManyJokers'
  | 'jokerEndNeeded'
  | 'notYourTurn'
  | 'wrongPhase'
  | 'cardNotInHand'
  | 'alreadyPlayed'
  | 'notPlayedYet'
  | 'wrongCombination'
  | 'jokerMismatch'
  | 'noSuchSeries'

export type SeriesResult =
  { ok: true; cards: Card[]; joker: JokerSlot | null } | { ok: false; reason: Reason }

/** One way of reading cards as a straight, with positions 1–14 (ace is 1 or 14). */
interface Layout {
  placed: { card: Card; position: number }[]
  /** Set when a free joker sits at an end rather than in a gap. */
  end: JokerEnd | null
}

const fail = (reason: Reason): SeriesResult => ({ ok: false, reason })

export function checkTrio(cards: Card[]): SeriesResult {
  const jokers = cards.filter((card) => isJoker(card.code))
  if (jokers.length > 1) return fail('tooManyJokers')
  const ranks = cards.filter((card) => !isJoker(card.code)).map((card) => rankOf(card.code)!)
  if (cards.length < 3 || ranks.length < 2 || new Set(ranks).size > 1) return fail('invalidSeries')
  const joker = jokers[0] ? { cardId: jokers[0].id, rank: ranks[0], suit: null } : null
  return { ok: true, cards, joker }
}

function straightLayouts(cards: Card[], fixedJoker?: JokerSlot): Layout[] {
  // A fixed joker counts as the card it stands for; a free one fills whatever is missing.
  const free = cards.find((card) => isJoker(card.code) && card.id !== fixedJoker?.cardId)
  const known = cards
    .filter((card) => card !== free)
    .map((card) =>
      isJoker(card.code)
        ? { card, rank: fixedJoker!.rank, suit: fixedJoker!.suit }
        : { card, rank: rankOf(card.code)!, suit: suitOf(card.code) }
    )
  const naturalRanks = known.filter(({ card }) => !isJoker(card.code)).map(({ rank }) => rank)
  if (
    cards.length < 4 ||
    naturalRanks.length < 3 ||
    new Set(naturalRanks).size < naturalRanks.length ||
    new Set(known.map(({ suit }) => suit)).size > 1
  )
    return []

  const aceMappings = known.reduce<Layout['placed'][]>(
    (mappings, { card, rank }) =>
      mappings.flatMap((placed) =>
        (rank === 1 ? [1, 14] : [rank]).map((position) => [...placed, { card, position }])
      ),
    [[]]
  )

  return aceMappings.flatMap((mapping): Layout[] => {
    const placed = [...mapping].sort((a, b) => a.position - b.position)
    const positions = placed.map(({ position }) => position)
    if (new Set(positions).size < positions.length) return []
    const min = positions[0]
    const max = positions[positions.length - 1]
    const gaps = max - min + 1 - positions.length
    if (!free) return gaps === 0 ? [{ placed, end: null }] : []
    if (gaps > 1) return []

    const withJoker = (position: number, end: JokerEnd | null): Layout => ({
      placed: [...placed, { card: free, position }].sort((a, b) => a.position - b.position),
      end
    })
    if (gaps === 1) {
      const gap = positions.findIndex((position, i) => position !== min + i)
      return [withJoker(min + gap, null)]
    }
    return [
      ...(min > 1 ? [withJoker(min - 1, 'low')] : []),
      ...(max < 14 ? [withJoker(max + 1, 'high')] : [])
    ]
  })
}

const endsOf = (layouts: Layout[]): JokerEnd[] =>
  (['low', 'high'] as const).filter((end) => layouts.some((layout) => layout.end === end))

export function checkStraight(
  cards: Card[],
  jokerEnd?: JokerEnd,
  fixedJoker?: JokerSlot
): SeriesResult {
  if (cards.filter((card) => isJoker(card.code)).length > 1) return fail('tooManyJokers')
  const layouts = straightLayouts(cards, fixedJoker)
  if (!layouts.length) return fail('invalidSeries')
  const chosen = layouts.find((layout) => jokerEnd && layout.end === jokerEnd)
  if (!chosen && endsOf(layouts).length > 1) return fail('jokerEndNeeded')
  const { placed } = chosen ?? layouts[0]

  let joker = fixedJoker ?? null
  const slot = placed.find(({ card }) => isJoker(card.code))
  if (!joker && slot) {
    const natural = cards.find((card) => !isJoker(card.code))!
    const rank = slot.position === 14 ? 1 : slot.position
    joker = { cardId: slot.card.id, rank, suit: suitOf(natural.code) }
  }
  return { ok: true, cards: placed.map(({ card }) => card), joker }
}

/** The ends a joker in `cards` may be declared at; empty when it fills a gap or is absent. */
export function straightJokerEnds(cards: Card[]): JokerEnd[] {
  if (cards.filter((card) => isJoker(card.code)).length !== 1) return []
  return endsOf(straightLayouts(cards))
}

export function extendSeries(series: Series, added: Card[], jokerEnd?: JokerEnd): SeriesResult {
  const cards = [...series.cards, ...added]
  if (series.kind === 'trio') return checkTrio(cards)
  return checkStraight(cards, jokerEnd, series.joker ?? undefined)
}
