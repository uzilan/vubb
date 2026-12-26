import { cardPoints, isJoker, rankOf, suitOf, type Card, type Suit } from './cards'
import type { LayDownGroup } from './moves'
import { checkStraight, straightJokerEnds, type JokerEnd } from './series'
import type { SetRule } from './state'

/** A possible series, as indices into the hand's distinct cards, one per card used. */
interface Candidate {
  kind: LayDownGroup['kind']
  uses: number[]
  jokerEnd?: JokerEnd
  points: number
}

const SUITS: Suit[] = ['c', 'd', 'h', 's']

/** The two jokers, and the two decks' copies of a card, are interchangeable. */
const keyOf = (card: Card) => (isJoker(card.code) ? 'joker' : card.code)

/** Every way to take some of `cards`, identical copies being indistinct. */
function selections(cards: Card[][]): Card[][] {
  return cards.reduce<Card[][]>(
    (chosen, copies) =>
      chosen.flatMap((taken) =>
        Array.from({ length: copies.length + 1 }, (_, n) => [...taken, ...copies.slice(0, n)])
      ),
    [[]]
  )
}

function trioSets(pools: Card[][], jokers: Card[]): Card[][] {
  return Array.from({ length: 13 }, (_, i) => i + 1).flatMap((rank) =>
    selections(pools.filter((copies) => rankOf(copies[0].code) === rank))
      .filter((naturals) => naturals.length >= 2)
      .flatMap((naturals) => [naturals, ...jokers.slice(0, 1).map((joker) => [...naturals, joker])])
      .filter((cards) => cards.length >= 3)
  )
}

function straightSets(pools: Card[][], jokers: Card[]): Card[][] {
  const found = new Map<string, Card[]>()
  for (const suit of SUITS) {
    const byRank = new Map(
      pools
        .filter((copies) => suitOf(copies[0].code) === suit)
        .map((copies) => [rankOf(copies[0].code)!, copies[0]])
    )
    /** Fills the positions from `position` upwards, one card each. */
    const extend = (position: number, run: Card[], jokerUsed: boolean) => {
      if (run.length >= 4) {
        const key = run.map(keyOf).sort().join()
        if (!found.has(key) && checkOrAmbiguous(run)) found.set(key, run)
      }
      if (position > 14) return
      const natural = byRank.get(position === 14 ? 1 : position)
      if (natural) extend(position + 1, [...run, natural], jokerUsed)
      if (!jokerUsed && jokers.length) extend(position + 1, [...run, jokers[0]], true)
    }
    for (let low = 1; low <= 11; low++) extend(low, [], false)
  }
  return [...found.values()]
}

function checkOrAmbiguous(cards: Card[]): boolean {
  const result = checkStraight(cards)
  return result.ok || result.reason === 'jokerEndNeeded'
}

/** Longest first, which lets the search stop early. */
function candidatesFor(pools: Card[][], rule: SetRule): Candidate[] {
  const jokers = pools.find((copies) => isJoker(copies[0].code)) ?? []
  const index = new Map(pools.map((copies, i) => [keyOf(copies[0]), i]))
  const candidate = (kind: Candidate['kind'], cards: Card[], jokerEnd?: JokerEnd): Candidate => ({
    kind,
    uses: cards.map((card) => index.get(keyOf(card))!),
    jokerEnd,
    points: cards.reduce((sum, card) => sum + cardPoints(card.code), 0)
  })

  const trios = rule.trios ? trioSets(pools, jokers) : []
  const straights = rule.straights ? straightSets(pools, jokers) : []
  return [
    ...trios.map((cards) => candidate('trio', cards)),
    ...straights.flatMap((cards) => {
      const ends = straightJokerEnds(cards)
      return ends.length === 2
        ? ends.map((end) => candidate('straight', cards, end))
        : [candidate('straight', cards)]
    })
  ].sort((a, b) => b.uses.length - a.uses.length || b.points - a.points)
}

/**
 * The ways of meeting `rule` that lay down the most cards, most points first, at most `cap`.
 */
export function findMaxLayDowns(hand: Card[], rule: SetRule, cap = 10): LayDownGroup[][] {
  const byKey = new Map<string, Card[]>()
  for (const card of hand) byKey.set(keyOf(card), [...(byKey.get(keyOf(card)) ?? []), card])
  const pools = [...byKey.values()]
  const candidates = candidatesFor(pools, rule)

  const left = pools.map((copies) => copies.length)
  const chosen: Candidate[] = []
  let best = 0
  let found: { groups: Candidate[]; points: number }[] = []

  function take({ uses }: Candidate): boolean {
    for (let i = 0; i < uses.length; i++) {
      if (left[uses[i]]-- > 0) continue
      for (let j = 0; j <= i; j++) left[uses[j]]++
      return false
    }
    return true
  }

  // Candidates are picked in list order, so each combination is visited only once.
  function search(
    start: number,
    trios: number,
    straights: number,
    size: number,
    points: number
  ): void {
    const groups = trios + straights
    if (!groups) {
      if (size < best) return
      if (size > best) found = []
      best = size
      found.push({ groups: [...chosen], points })
      found.sort((a, b) => b.points - a.points)
      found.length = Math.min(found.length, cap)
      return
    }
    for (let i = start; i < candidates.length; i++) {
      const next = candidates[i]
      const bound = size + Math.min(groups * next.uses.length, hand.length - size)
      // Later candidates are no longer, so none of them can do better either.
      if (bound < best) return
      const isTrio = next.kind === 'trio'
      if (!(isTrio ? trios : straights) || !take(next)) continue
      chosen.push(next)
      search(
        i,
        trios - (isTrio ? 1 : 0),
        straights - (isTrio ? 0 : 1),
        size + next.uses.length,
        points + next.points
      )
      chosen.pop()
      for (const use of next.uses) left[use]++
    }
  }
  search(0, rule.trios, rule.straights, 0, 0)

  return found.map(({ groups }) => {
    const taken = pools.map(() => 0)
    // Trios first, whatever order the search picked them in.
    return [...groups]
      .sort((a, b) => b.kind.localeCompare(a.kind))
      .map(({ kind, uses, jokerEnd }) => ({
        kind,
        cardIds: uses.map((use) => pools[use][taken[use]++].id),
        ...(jokerEnd && { jokerEnd })
      }))
  })
}
