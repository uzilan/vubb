// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'

vi.mock('firebase/compat/app', () => ({
  default: { firestore: vi.fn() }
}))

import { CModal } from '@coreui/vue/dist/esm/components/modal'
import InstructionsWrapper from '@/components/instructions/InstructionsWrapper.vue'
import VsComputer from '@/components/vs-computer/VsComputer.vue'
import { mulberry32 } from '@/game/cards'
import { newGame, type GameState, type Phase } from '@/game/state'
import { inter } from '@/i18n'
import { useVsComputerStore } from '@/stores/VsComputerStore'

function gameIn(phase: Phase, current = 0): GameState {
  const game = newGame(['Me', 'Anna', 'Bo', 'Cleo'], mulberry32(1))
  return { ...game, phase, current }
}

const draw: Phase = { kind: 'draw', buyable: false }
const play: Phase = { kind: 'play' }
const buying = (seat: number): Phase => ({ kind: 'buying', order: [seat], index: 0 })

function mountWith(game: GameState) {
  const store = useVsComputerStore()
  store.game = game
  const playSpy = vi.spyOn(store, 'play')
  const wrapper = mount(VsComputer, { global: { plugins: [inter] } })
  return { store, playSpy, wrapper }
}

type Wrapper = ReturnType<typeof mountWith>['wrapper']

const button = (wrapper: Wrapper, text: string) =>
  wrapper.findAll('button').find((found) => found.text() === text)

async function selectCard(wrapper: Wrapper, index = 0) {
  const card = wrapper.findAll('.hand-card')[index]
  await card.trigger('pointerdown', { clientX: 0, clientY: 0 })
  await card.trigger('pointerup', { clientX: 0, clientY: 0 })
  return Number(card.attributes('data-id'))
}

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
})

afterEach(() => {
  useVsComputerStore().quit()
  vi.useRealTimers()
})

describe('VsComputer', () => {
  test('resumes a restored game on a computer turn', () => {
    const { store } = mountWith(gameIn(draw, 1))

    vi.advanceTimersByTime(700)

    expect(store.game!.history.at(-1)?.seat).toBe(1)
  })

  test('offers the discard for sale', async () => {
    const game = gameIn(buying(0), 1)
    const { playSpy, wrapper } = mountWith(game)

    expect(wrapper.find('.buy-bar').text()).toContain('? You also draw an extra card')
    expect(wrapper.find('.buy-bar i').text()).toBe('You also draw an extra card')
    expect(wrapper.find('.discard-pile').classes()).toContain('offered')
    expect(button(wrapper, 'Pass')).toBeDefined()

    await button(wrapper, 'Buy')!.trigger('click')

    expect(playSpy).toHaveBeenCalledWith({ type: 'buy' })
  })

  test('passes', async () => {
    const { playSpy, wrapper } = mountWith(gameIn(buying(0), 1))

    await button(wrapper, 'Pass')!.trigger('click')

    expect(playSpy).toHaveBeenCalledWith({ type: 'pass' })
  })

  test.each(['Buy', 'Pass'])('%s clears the selection', async (label) => {
    const { wrapper } = mountWith(gameIn(buying(0), 1))
    await selectCard(wrapper)

    await button(wrapper, label)!.trigger('click')

    expect(wrapper.find('.hand-card.selected').exists()).toBe(false)
  })

  test.each([
    ['on your draw turn', draw, 0, true],
    ['on a computer draw turn', draw, 1, false],
    ['while you play', play, 0, false]
  ])('highlights both piles %s', (_, phase, current, active) => {
    const { wrapper } = mountWith(gameIn(phase, current))

    expect(wrapper.find('.draw-pile').classes().includes('active')).toBe(active)
    expect(wrapper.find('.discard-pile').classes().includes('active')).toBe(active)
  })

  test('shows no instructions while a computer decides', () => {
    const { wrapper } = mountWith(gameIn(buying(2), 1))

    expect(wrapper.find('.buy-bar').classes()).toContain('hidden')
    expect(wrapper.find('.buy-bar').text()).toBe('')
    expect(wrapper.find('.discard-pile').classes()).not.toContain('offered')
  })

  test('draws from the pile on your turn', async () => {
    const { store, wrapper } = mountWith(gameIn(draw))
    expect(wrapper.text()).toContain('Draw from the pile or take the discard')

    await wrapper.find('.draw-pile').trigger('click')

    expect(store.game!.players[0].hand).toHaveLength(8)
  })

  test('takes the discard on your turn', async () => {
    const { playSpy, wrapper } = mountWith(gameIn(draw))

    await wrapper.find('.discard-pile').trigger('click')

    expect(playSpy).toHaveBeenCalledWith({ type: 'takeDiscard' })
  })

  test('ignores the piles on a computer turn', async () => {
    const game = gameIn(draw, 1)
    const { store, wrapper } = mountWith(game)
    const before = JSON.stringify(store.game)

    await wrapper.find('.draw-pile').trigger('click')
    await wrapper.find('.discard-pile').trigger('click')

    expect(JSON.stringify(store.game)).toBe(before)
  })

  test('discards the selected card by tapping the discard pile', async () => {
    const { playSpy, wrapper } = mountWith(gameIn(play))
    expect(wrapper.text()).toContain('Select a card to discard')
    expect(wrapper.find('.discard-pile').classes()).not.toContain('active')

    const cardId = await selectCard(wrapper)

    expect(wrapper.text()).toContain('Tap the discard pile to discard it')
    expect(wrapper.find('.discard-pile').classes()).toContain('active')
    expect(button(wrapper, 'Discard')).toBeUndefined()

    await wrapper.find('.discard-pile').trigger('click')

    expect(playSpy).toHaveBeenCalledWith({ type: 'discard', cardId })
    expect(wrapper.find('.hand-card.selected').exists()).toBe(false)
  })

  test('offers to lay down only before having played', async () => {
    const game = gameIn(play)
    // two trios, what the first set asks for
    game.players[0].hand = ['c9', 'd9', 'h9', 's2', 'c2', 'd2', 'hk'].map((code, id) => ({
      id: 900 + id,
      code
    }))
    const { store, wrapper } = mountWith(game)
    expect(button(wrapper, 'Lay down')).toBeDefined()

    store.game!.players[0].hasPlayed = true
    await flushPromises()

    expect(button(wrapper, 'Lay down')).toBeUndefined()
    expect(wrapper.text()).toContain('Select a card to add to a series or discard')
    await selectCard(wrapper)
    expect(wrapper.text()).toContain('Tap a series to add it, or the discard pile to discard it')
  })

  test('tells what happened last, the newest first', () => {
    const game = gameIn(draw)
    game.history = [
      { seat: 1, type: 'drawPile', cardCode: null },
      { seat: 2, type: 'discard', cardCode: 'd0' }
    ]

    const { wrapper } = mountWith(game)

    expect(wrapper.findAll('.status').map((line) => line.text())).toEqual([
      'Bo discarded 10♦',
      'Anna drew from the pile'
    ])
    expect(wrapper.find('.status .red').text()).toBe('♦')
  })

  test('leaves passes out of the log', () => {
    const game = gameIn(draw)
    game.history = [
      { seat: 2, type: 'discard', cardCode: 'd0' },
      { seat: 1, type: 'pass', cardCode: null }
    ]

    const { wrapper } = mountWith(game)

    expect(wrapper.findAll('.status').map((line) => line.text())).toEqual(['Bo discarded 10♦'])
  })

  test('plays on with a game saved before there was a history', async () => {
    const game = gameIn(draw) as Partial<GameState>
    delete game.history

    const { wrapper } = mountWith(game as GameState)
    expect(wrapper.find('.status').exists()).toBe(false)

    await wrapper.find('.draw-pile').trigger('click')

    expect(wrapper.find('.status').text()).toBe('Me drew from the pile')
  })

  test('opens the scores', async () => {
    const { wrapper } = mountWith(gameIn(draw))
    expect(wrapper.find('.drawer').classes()).not.toContain('open')

    await button(wrapper, 'Scores')!.trigger('click')

    expect(wrapper.find('.drawer').classes()).toContain('open')
  })

  test.each([
    ['on your turn', 0],
    ['on a computer turn', 1]
  ])('opens the rules %s', async (_, current) => {
    const { wrapper } = mountWith(gameIn(draw, current))
    const rules = wrapper.get('.top-bar').getComponent(InstructionsWrapper)
    expect(rules.getComponent(CModal).props('visible')).toBe(false)

    await rules.get('.instructions-button').trigger('click')

    expect(rules.getComponent(CModal).props('visible')).toBe(true)
  })

  test('follows the window between portrait and landscape, with no toggle', async () => {
    const resize = (width: number, height: number) => {
      vi.stubGlobal('innerWidth', width)
      vi.stubGlobal('innerHeight', height)
      window.dispatchEvent(new Event('resize'))
    }
    resize(390, 844)
    const { wrapper } = mountWith(gameIn(draw))
    expect(wrapper.find('.orient-toggle').exists()).toBe(false)
    expect(wrapper.find('.vs').classes()).not.toContain('landscape')

    resize(844, 390)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.vs').classes()).toContain('landscape')

    vi.unstubAllGlobals()
  })

  test('only shrinks as the game changes height, so it cannot flicker', async () => {
    let observed = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          observed = callback
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    )
    let height = 500
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(420)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => height)
    vi.stubGlobal('innerWidth', 1500)
    vi.stubGlobal('innerHeight', 800)
    const { store, wrapper } = mountWith(gameIn(draw))
    const zoom = async () => {
      await wrapper.vm.$nextTick()
      return wrapper.find('.vs').attributes('style')
    }
    expect(await zoom()).toContain('zoom: 1.6')

    // a row wraps: taller, so smaller
    height = 640
    observed()
    expect(await zoom()).toContain('zoom: 1.25')

    // the row fits again at the smaller size: stays small instead of looping
    height = 500
    observed()
    expect(await zoom()).toContain('zoom: 1.25')

    window.dispatchEvent(new Event('resize'))
    expect(await zoom()).toContain('zoom: 1.6')

    height = 640
    observed()
    height = 500
    store.game = { ...store.game!, setIndex: 1 }
    observed()
    expect(await zoom()).toContain('zoom: 1.6')

    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  test('marks the cards of the latest pickup until the user gives one away', async () => {
    const game = gameIn(draw)
    const { store, wrapper } = mountWith(game)
    const [me] = game.players
    const drawn = { id: 990, code: 'h7' }
    const bought = [
      { id: 991, code: 's7' },
      { id: 992, code: 'c3' }
    ]
    const withHand = (hand: typeof me.hand) => ({
      ...store.game!,
      players: [{ ...me, hand }, ...store.game!.players.slice(1)]
    })
    const fresh = () =>
      wrapper.findAll('.hand-card.fresh').map((card) => card.attributes('data-id'))

    expect(fresh()).toEqual([])

    store.game = withHand([...me.hand, drawn])
    await flushPromises()
    expect(fresh()).toEqual(['990'])

    // a buy replaces the marks with the bought card and its extra card
    store.game = withHand([...me.hand, drawn, ...bought])
    await flushPromises()
    expect(fresh().sort()).toEqual(['991', '992'])

    store.game = withHand([...me.hand.slice(1), drawn, ...bought])
    await flushPromises()
    expect(fresh()).toEqual([])
  })

  test('scales the game to fill a desktop window, but not a phone', async () => {
    // the game's size before zooming; jsdom does no layout
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(420)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(500)
    const resize = (width: number, height: number) => {
      vi.stubGlobal('innerWidth', width)
      vi.stubGlobal('innerHeight', height)
      window.dispatchEvent(new Event('resize'))
    }
    resize(1500, 800)
    const { wrapper } = mountWith(gameIn(draw))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.vs').attributes('style')).toContain('zoom: 1.6')

    resize(1500, 1200)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.vs').attributes('style')).toContain('zoom: 2')

    resize(390, 844)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.vs').attributes('style')).toContain('zoom: 1')

    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
})

describe('VsComputer results and quitting', () => {
  const mountGame = (phase: Phase) => {
    const store = useVsComputerStore()
    store.game = gameIn(phase)
    const wrapper = mount(VsComputer, {
      global: { plugins: [inter], stubs: { teleport: true, transition: false } }
    })
    return { store, wrapper }
  }
  const modalButton = (wrapper: ReturnType<typeof mountGame>['wrapper'], text: string) =>
    wrapper.findAll('.modal button').find((found) => found.text() === text)!

  test.each([
    [draw, false],
    [{ kind: 'setOver' } as Phase, true],
    [{ kind: 'gameOver' } as Phase, true]
  ])('shows the results only when a set is over (%o)', (phase, shown) => {
    const { wrapper } = mountGame(phase)

    expect(wrapper.find('.set-results').exists()).toBe(shown)
  })

  test('can quit from the results of a set', async () => {
    const { store, wrapper } = mountGame({ kind: 'setOver' })
    const overlayButton = (text: string) =>
      wrapper.findAll('.set-results button').find((found) => found.text() === text)!

    expect(wrapper.findAll('.set-results button').map((found) => found.text())).not.toContain(
      'Back'
    )
    await overlayButton('Quit game').trigger('click')
    await flushPromises()
    expect(store.game).not.toBeNull()
    await modalButton(wrapper, 'Quit game').trigger('click')

    expect(store.game).toBeNull()
  })

  test('quits only after confirmation', async () => {
    const { store, wrapper } = mountGame(draw)

    await wrapper.get('.quit-btn').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Quit this game?')
    await modalButton(wrapper, 'Cancel').trigger('click')
    expect(store.game).not.toBeNull()

    await wrapper.get('.quit-btn').trigger('click')
    await flushPromises()
    await modalButton(wrapper, 'Quit game').trigger('click')

    expect(store.game).toBeNull()
  })
})
