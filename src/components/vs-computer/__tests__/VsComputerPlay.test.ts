// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'

vi.mock('firebase/compat/app', () => ({
  default: { firestore: vi.fn() }
}))

import Card from '@/components/instructions/Card.vue'
import VsComputer from '@/components/vs-computer/VsComputer.vue'
import { mulberry32, type Card as PlayingCard } from '@/game/cards'
import { findMaxLayDowns } from '@/game/combos'
import type { Series } from '@/game/series'
import { newGame, SETS, type GameState } from '@/game/state'
import { inter } from '@/i18n'
import { useVsComputerStore } from '@/stores/VsComputerStore'

const cards = (codes: string, from = 0): PlayingCard[] =>
  codes.split(' ').map((code, i) => ({ id: from + i, code }))

const trioOfNines: Series = {
  id: 1,
  owner: 1,
  kind: 'trio',
  cards: cards('s9 h9 d9', 100),
  joker: null
}

const straight = (codes: string, joker: Series['joker'] = null): Series => ({
  id: 0,
  owner: 0,
  kind: 'straight',
  cards: cards(codes, 200),
  joker
})

/** Your turn to play; having a table means you have laid down. */
function playing(codes: string, { setIndex = 0, table = [] as Series[] } = {}): GameState {
  const game = newGame(['Me', 'Anna', 'Bo', 'Cleo'], mulberry32(1))
  const players = game.players.map((player, seat) =>
    seat ? player : { ...player, hand: cards(codes), hasPlayed: table.length > 0 }
  )
  return { ...game, players, setIndex, table, current: 0, phase: { kind: 'play' } }
}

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

const click = (wrapper: Wrapper, text: string) => button(wrapper, text)!.trigger('click')

/** The card with this id in the fixture hand, i.e. its index in the hand's codes. */
async function select(wrapper: Wrapper, id: number) {
  const card = wrapper.find(`.hand-card[data-id="${id}"]`)
  await card.trigger('pointerdown', { clientX: 0, clientY: 0 })
  await card.trigger('pointerup', { clientX: 0, clientY: 0 })
}

/** The series on the table, in the order of the owner rows: computers first. */
const series = (wrapper: Wrapper) => wrapper.findAll('.owner-row:not(.preview-row) .series')

const bar = (wrapper: Wrapper) => wrapper.find('.buy-bar')
const handSize = (wrapper: Wrapper) => wrapper.findAll('.hand-card').length
const previewCards = (wrapper: Wrapper) => wrapper.findAll('.preview-row .series-cards > *')

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
})

afterEach(() => {
  useVsComputerStore().quit()
  vi.useRealTimers()
})

describe('laying down', () => {
  const setTwo = 'd5 d6 d8 bj sq hq dq c2'
  const setThree = 'd5 d6 d7 bj sj sq sk s1 c2'

  test('previews the cards and lays them down on confirm', async () => {
    const { playSpy, wrapper } = mountWith(playing(setTwo, { setIndex: 1 }))
    const groups = findMaxLayDowns(cards(setTwo), SETS[1])[0]

    await click(wrapper, 'Lay down')

    expect(bar(wrapper).text()).toContain('Lay down like this?')
    expect(previewCards(wrapper)).toHaveLength(7)
    expect(wrapper.find('.preview-row').text()).toContain('🃏 = 7♦')
    expect(handSize(wrapper)).toBe(1)
    expect(button(wrapper, '›')).toBeUndefined()
    expect(playSpy).not.toHaveBeenCalled()

    await click(wrapper, 'Confirm')

    expect(playSpy).toHaveBeenCalledWith({ type: 'layDown', groups })
    expect(wrapper.find('.preview-row').exists()).toBe(false)
    expect(handSize(wrapper)).toBe(1)
  })

  test('steps through the options and cancels', async () => {
    const { playSpy, wrapper } = mountWith(playing(setThree, { setIndex: 2 }))

    await click(wrapper, 'Lay down')
    expect(bar(wrapper).text()).toContain('1/2')
    const first = wrapper.find('.preview-row .joker-note').text()

    await click(wrapper, '›')
    expect(bar(wrapper).text()).toContain('2/2')
    const second = wrapper.find('.preview-row .joker-note').text()
    expect([first, second].sort()).toEqual(['🃏 = 4♦', '🃏 = 8♦'])

    await click(wrapper, '›')
    expect(bar(wrapper).text()).toContain('1/2')
    await click(wrapper, '‹')
    expect(bar(wrapper).text()).toContain('2/2')

    await click(wrapper, 'Cancel')

    expect(wrapper.find('.preview-row').exists()).toBe(false)
    expect(handSize(wrapper)).toBe(9)
    expect(playSpy).not.toHaveBeenCalled()
  })

  test('clears the selection and does not discard during the preview', async () => {
    const { playSpy, wrapper } = mountWith(playing(setTwo, { setIndex: 1 }))
    await select(wrapper, 7)

    await click(wrapper, 'Lay down')
    expect(wrapper.find('.hand-card.selected').exists()).toBe(false)
    await select(wrapper, 7)
    await wrapper.find('.discard-pile').trigger('click')

    expect(playSpy).not.toHaveBeenCalled()
  })

  test('says when there is nothing to lay down', async () => {
    const { wrapper } = mountWith(playing('d5 c9 h2 sk'))

    await click(wrapper, 'Lay down')

    expect(bar(wrapper).text()).toContain("You can't lay down yet")
    expect(wrapper.find('.preview-row').exists()).toBe(false)
    expect(handSize(wrapper)).toBe(4)
  })
})

describe('adding to series', () => {
  test('adds the selected card to a series it fits', async () => {
    const table = [straight('d5 d6 d7 d8'), trioOfNines]
    const { playSpy, wrapper } = mountWith(playing('c9 h2', { table }))

    await select(wrapper, 0)
    const [nines, run] = series(wrapper)
    expect(nines.classes()).toContain('target')
    expect(run.classes()).not.toContain('target')

    await nines.trigger('click')

    expect(playSpy).toHaveBeenCalledWith({ type: 'addToSeries', seriesId: 1, cardIds: [0] })
  })

  test('asks which card a joker is when both ends fit', async () => {
    const table = [straight('d5 d6 d7 d8')]
    const { playSpy, wrapper } = mountWith(playing('bj h2', { table }))
    await select(wrapper, 0)

    await series(wrapper)[0].trigger('click')

    expect(bar(wrapper).text()).toContain('Joker as')
    expect(series(wrapper)[0].classes()).toContain('choosing')
    expect(button(wrapper, '4♦')).toBeDefined()

    await click(wrapper, 'Cancel')
    expect(button(wrapper, '4♦')).toBeUndefined()

    await series(wrapper)[0].trigger('click')
    await click(wrapper, '9♦')

    expect(playSpy).toHaveBeenCalledOnce()
    expect(playSpy).toHaveBeenCalledWith({
      type: 'addToSeries',
      seriesId: 0,
      cardIds: [0],
      jokerEnd: 'high'
    })
  })

  test('does not ask where a joker goes in a trio', async () => {
    const { playSpy, wrapper } = mountWith(playing('bj h2', { table: [trioOfNines] }))
    await select(wrapper, 0)

    await series(wrapper)[0].trigger('click')

    expect(playSpy).toHaveBeenCalledWith({ type: 'addToSeries', seriesId: 1, cardIds: [0] })
  })

  test('has no targets on a computer turn', async () => {
    const game = playing('c9 h2', { table: [trioOfNines] })
    const { playSpy, wrapper } = mountWith({ ...game, current: 1 })
    await select(wrapper, 0)

    expect(series(wrapper)[0].classes()).not.toContain('target')
    await series(wrapper)[0].trigger('click')

    expect(playSpy).not.toHaveBeenCalled()
  })
})

describe('swapping a joker', () => {
  const withJoker = () => straight('d5 d6 bj d8', { cardId: 202, rank: 7, suit: 'd' })

  async function swapIn() {
    const mounted = mountWith(playing('d7 c3', { table: [withJoker(), trioOfNines] }))
    await select(mounted.wrapper, 0)
    const run = series(mounted.wrapper)[1]
    expect(run.classes()).toContain('target')
    await run.trigger('click')
    return mounted
  }

  test('sends one move once the joker has a new series', async () => {
    const { playSpy, wrapper } = await swapIn()

    expect(bar(wrapper).text()).toContain('Tap a series without a joker to put it in')
    expect(bar(wrapper).findComponent(Card).props('code')).toBe('bj')
    expect(button(wrapper, 'Cancel')).toBeUndefined()
    expect(handSize(wrapper)).toBe(1)
    expect(series(wrapper).map((found) => found.classes('target'))).toEqual([true, true])
    await select(wrapper, 1)
    await wrapper.find('.discard-pile').trigger('click')
    expect(playSpy).not.toHaveBeenCalled()

    await series(wrapper)[0].trigger('click')

    expect(playSpy).toHaveBeenCalledOnce()
    expect(playSpy).toHaveBeenCalledWith({
      type: 'swapJoker',
      seriesId: 0,
      cardId: 0,
      jokerTo: { seriesId: 1 }
    })
    expect(wrapper.find('.error').exists()).toBe(false)
  })

  test('asks for the end when the joker goes back into the straight', async () => {
    const { playSpy, wrapper } = await swapIn()

    await series(wrapper)[1].trigger('click')

    expect(bar(wrapper).text()).toContain('Joker as')
    expect(bar(wrapper).findComponent(Card).props('code')).toBe('bj')
    expect(button(wrapper, 'Cancel')).toBeUndefined()
    expect(series(wrapper)[1].classes()).toContain('choosing')

    await click(wrapper, '9♦')

    expect(playSpy).toHaveBeenCalledWith({
      type: 'swapJoker',
      seriesId: 0,
      cardId: 0,
      jokerTo: { seriesId: 0, jokerEnd: 'high' }
    })
    expect(wrapper.find('.error').exists()).toBe(false)
  })
})

describe('after taking a card', () => {
  test.each(['.discard-pile', '.draw-pile'])('%s clears the selection', async (pile) => {
    const game = playing('c9 h2')
    const { store, playSpy, wrapper } = mountWith({
      ...game,
      phase: { kind: 'draw', buyable: false }
    })
    await select(wrapper, 0)

    await wrapper.find(pile).trigger('click')
    expect(wrapper.find('.hand-card.selected').exists()).toBe(false)
    await wrapper.find('.discard-pile').trigger('click')

    expect(playSpy).toHaveBeenCalledOnce()
    expect(store.game!.players[0].hand).toHaveLength(3)
  })
})
