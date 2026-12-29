import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { chooseMove } from '@/game/ai'
import { mulberry32 } from '@/game/cards'
import { actor, newGame, type GameState, type Phase } from '@/game/state'
import { stateWith } from '@/game/__tests__/helpers'
import { useVsComputerStore } from '@/stores/VsComputerStore'

vi.mock('firebase/compat/app', () => ({
  default: { initializeApp: vi.fn(), firestore: vi.fn() }
}))

vi.mock('@/game/ai', async (importOriginal) => {
  const ai = await importOriginal<typeof import('@/game/ai')>()
  return { chooseMove: vi.fn(ai.chooseMove) }
})

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
})

afterEach(() => {
  // The pending timer lives in the module, so it would leak into the next test.
  useVsComputerStore().quit()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const drawState = (current: number, phase: Phase = { kind: 'draw', buyable: false }) =>
  stateWith({
    hands: [
      ['2H', '5S'],
      ['3H', '6S'],
      ['4H', '7S'],
      ['8H', '9S']
    ],
    drawPile: ['KD', 'QC'],
    discardPile: ['TD'],
    current,
    phase
  })

const storeWith = (game: GameState) => {
  const store = useVsComputerStore()
  store.game = game
  return store
}

const copy = (game: GameState | null): GameState => JSON.parse(JSON.stringify(game))

describe('start', () => {
  test('seats the human first, then Anna, Bo and Cleo', () => {
    const store = useVsComputerStore()

    store.start('Uzi')

    expect(store.game!.players.map((player) => player.name)).toEqual(['Uzi', 'Anna', 'Bo', 'Cleo'])
  })

  test('seats the chosen number of computer players', () => {
    const store = useVsComputerStore()

    store.start('Uzi', 7)

    expect(store.game!.players.map((player) => player.name)).toEqual([
      'Uzi',
      'Anna',
      'Bo',
      'Cleo',
      'Dag',
      'Eva',
      'Finn',
      'Greta'
    ])
    store.start('Uzi', 2)
    expect(store.game!.players).toHaveLength(3)
  })

  test('drops a custom hand order but keeps a rank sort', () => {
    const store = useVsComputerStore()
    store.setSort('custom')
    store.setCustomOrder([3, 1])

    store.start('Uzi')

    expect(store.sortMode).toBe('suit')
    expect(store.customOrder).toEqual([])

    store.setSort('rank')
    store.start('Uzi')

    expect(store.sortMode).toBe('rank')
  })
})

describe('the deal', () => {
  test.each([
    ['a new game', drawState(0), (store: ReturnType<typeof storeWith>) => store.start('Uzi')],
    [
      'a new set',
      drawState(0, { kind: 'setOver' }),
      (store: ReturnType<typeof storeWith>) => store.nextSet()
    ]
  ])('no computer moves in %s until the deal is over', (_, game, deal) => {
    const store = storeWith(game)
    deal(store)
    store.game!.current = 1

    store.resume()
    expect(store.dealing).toBe(true)
    expect(vi.getTimerCount()).toBe(0)

    store.dealt()
    vi.advanceTimersByTime(700)

    expect(store.dealing).toBe(false)
    expect(store.game!.history.at(-1)!.seat).toBe(1)
  })

  test('quitting ends it', () => {
    const store = useVsComputerStore()
    store.start('Uzi')

    store.quit()

    expect(store.dealing).toBe(false)
  })
})

describe('computer turns', () => {
  test('a computer moves only after 700 ms', () => {
    const store = storeWith(drawState(1))
    const before = copy(store.game)

    store.resume()
    store.resume()
    vi.advanceTimersByTime(699)

    expect(store.game).toEqual(before)
    expect(vi.getTimerCount()).toBe(1)

    vi.advanceTimersByTime(1)

    expect(store.game!.history.at(-1)!.seat).toBe(1)
  })

  test('the loop stops when it is the human to act', () => {
    const store = storeWith(newGame(['Uzi', 'Anna', 'Bo', 'Cleo'], mulberry32(1)))
    store.game!.current = 1

    store.resume()
    vi.advanceTimersByTime(10_000)

    expect(actor(store.game!)).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    const stopped = copy(store.game)
    vi.advanceTimersByTime(10_000)
    expect(store.game).toEqual(stopped)
  })

  test.each([
    { phase: { kind: 'buying', order: [1, 2], index: 0 } as Phase, fallback: 'pass' },
    { phase: { kind: 'draw', buyable: false } as Phase, fallback: 'drawPile' },
    { phase: { kind: 'play' } as Phase, fallback: 'discard' }
  ])('a rejected computer move falls back to $fallback', ({ phase, fallback }) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(chooseMove).mockReturnValueOnce({ type: 'discard', cardId: -1 })
    const store = storeWith(drawState(1, phase))

    store.resume()
    vi.advanceTimersByTime(700)

    expect(error).toHaveBeenCalledOnce()
    expect(store.game!.history.at(-1)).toMatchObject({ seat: 1, type: fallback })
  })
})

describe('play', () => {
  test('applies the move for the human and hands over to the computers', () => {
    const store = storeWith(drawState(0))

    store.play({ type: 'takeDiscard' })
    store.play({ type: 'discard', cardId: store.game!.players[0].hand[0].id })

    expect(store.game!.current).toBe(1)
    expect(vi.getTimerCount()).toBe(1)
  })

  test('a rejected move is logged and changes nothing', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const store = storeWith(drawState(2))
    const before = copy(store.game)

    store.play({ type: 'discard', cardId: store.game!.players[0].hand[0].id })

    expect(error).toHaveBeenCalledOnce()
    expect(store.game).toEqual(before)
  })
})

describe('resume after a reload', () => {
  test('does nothing while the human is deciding whether to buy', () => {
    const store = storeWith(drawState(3, { kind: 'buying', order: [0, 1], index: 0 }))

    store.resume()

    expect(vi.getTimerCount()).toBe(0)
  })

  test('lets the computer whose decision it is move', () => {
    const store = storeWith(drawState(2, { kind: 'buying', order: [3, 0], index: 0 }))

    store.resume()
    vi.advanceTimersByTime(700)

    expect(store.game!.history.at(-1)!.seat).toBe(3)
  })
})

describe('quit', () => {
  test('drops the game and the pending move', () => {
    const store = storeWith(drawState(1))
    store.resume()

    store.quit()
    vi.advanceTimersByTime(10_000)

    expect(store.game).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('nextSet', () => {
  test('deals the next set and drops the custom hand order', () => {
    const store = storeWith(drawState(0, { kind: 'setOver' }))
    store.setSort('custom')
    store.setCustomOrder([3, 1])

    store.nextSet()

    expect(store.game!.setIndex).toBe(1)
    expect(store.game!.players[0].hand).toHaveLength(8)
    expect(store.customOrder).toEqual([])
    expect(store.sortMode).toBe('suit')
  })

  test('ignores a repeated tap', () => {
    const store = storeWith(drawState(0, { kind: 'setOver' }))
    store.nextSet()
    const dealt = copy(store.game)

    store.nextSet()

    expect(store.game).toEqual(dealt)
  })
})
