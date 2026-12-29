// @vitest-environment jsdom
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'

vi.mock('firebase/compat/app', () => ({
  default: { firestore: vi.fn() }
}))

import Hand from '@/components/vs-computer/Hand.vue'
import { inter } from '@/i18n'
import { useVsComputerStore } from '@/stores/VsComputerStore'

const cards = ['c2', 'c3', 'c4'].map((code, i) => ({ id: i + 10, code }))

const mountHand = (props = {}) =>
  mount(Hand, {
    props: { cards, selected: null, hidden: [], fresh: [], isTurn: false, ...props },
    global: { plugins: [inter] }
  })

type Wrapper = ReturnType<typeof mountHand>

const card = (wrapper: Wrapper, index: number) => wrapper.findAll('.hand-card')[index]

/** jsdom has no layout: lay the cards out as 40px wide boxes side by side. */
const layOut = (wrapper: Wrapper) =>
  wrapper.findAll('.hand-card').forEach((found, i) => {
    found.element.getBoundingClientRect = () =>
      ({ left: i * 40, width: 40, top: 0, bottom: 64 }) as DOMRect
  })

/** Presses the card at `index`, moves the pointer `dx` pixels to the right and lets go. */
const gesture = async (wrapper: Wrapper, index: number, dx = 0) => {
  layOut(wrapper)
  const target = card(wrapper, index)
  const x = index * 40 + 20
  await target.trigger('pointerdown', { clientX: x, clientY: 30 })
  if (dx) await target.trigger('pointermove', { clientX: x + dx, clientY: 30 })
  await target.trigger('pointerup', { clientX: x + dx, clientY: 30 })
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('Hand', () => {
  test('tapping a card selects it', async () => {
    const wrapper = mountHand()

    await gesture(wrapper, 1)

    expect(wrapper.emitted('select')).toEqual([[11]])
  })

  test('tapping the selected card deselects it', async () => {
    const wrapper = mountHand({ selected: 11 })

    expect(card(wrapper, 1).classes()).toContain('selected')
    await gesture(wrapper, 1)

    expect(wrapper.emitted('select')).toEqual([[null]])
  })

  test('hidden cards are left out and not counted', () => {
    const wrapper = mountHand({ hidden: [11] })

    expect(wrapper.findAll('.hand-card')).toHaveLength(2)
    expect(wrapper.text()).not.toContain('Your turn')
  })

  test('shows when it is your turn', () => {
    const wrapper = mountHand({ isTurn: true })

    expect(wrapper.text()).toContain('Your turn')
    expect(wrapper.find('.is-current').exists()).toBe(true)
  })

  test('a move shorter than 8px is still a tap', async () => {
    const wrapper = mountHand()

    await gesture(wrapper, 0, 3)

    expect(wrapper.emitted('select')).toEqual([[10]])
    expect(wrapper.emitted('reorder')).toBeUndefined()
  })

  test('dragging past the next card swaps them', async () => {
    const wrapper = mountHand()

    await gesture(wrapper, 0, 45)

    expect(wrapper.emitted('reorder')).toEqual([[[11, 10, 12]]])
    expect(wrapper.emitted('select')).toBeUndefined()
  })

  test('dropping near the bottom of a row ignores the row below', async () => {
    const many = ['c2', 'c3', 'c4', 'c5', 'c6', 'c7'].map((code, i) => ({ id: i + 10, code }))
    const wrapper = mountHand({ cards: many })
    // two rows of three, 2px apart
    wrapper.findAll('.hand-card').forEach((found, i) => {
      const top = i < 3 ? 0 : 66
      found.element.getBoundingClientRect = () =>
        ({ left: (i % 3) * 40, width: 40, top, bottom: top + 64 }) as DOMRect
    })
    const target = card(wrapper, 0)

    await target.trigger('pointerdown', { clientX: 20, clientY: 50 })
    await target.trigger('pointermove', { clientX: 105, clientY: 50 })
    await target.trigger('pointerup', { clientX: 105, clientY: 50 })

    expect(wrapper.emitted('reorder')).toEqual([[[11, 12, 10, 13, 14, 15]]])
  })

  test.each([
    ['above', -20, 0, 65, [11, 10, 12]],
    ['below', 100, 2, 25, [10, 12, 11]]
  ])('a drag %s the rows goes by its x position', async (_, clientY, index, x, order) => {
    const wrapper = mountHand()
    layOut(wrapper)
    const target = card(wrapper, index)

    await target.trigger('pointerdown', { clientX: index * 40 + 20, clientY: 30 })
    await target.trigger('pointermove', { clientX: x, clientY })
    await target.trigger('pointerup', { clientX: x, clientY })

    expect(wrapper.emitted('reorder')).toEqual([[order]])
  })

  test('dragging keeps hidden cards in place', async () => {
    const wrapper = mountHand({ hidden: [11] })

    await gesture(wrapper, 0, 45)

    expect(wrapper.emitted('reorder')).toEqual([[[11, 12, 10]]])
  })

  test('a cancelled drag changes nothing', async () => {
    const wrapper = mountHand()
    layOut(wrapper)
    const target = card(wrapper, 0)

    await target.trigger('pointerdown', { clientX: 20, clientY: 30 })
    await target.trigger('pointermove', { clientX: 65, clientY: 30 })
    await target.trigger('pointercancel')
    await target.trigger('pointerup')

    expect(wrapper.emitted('reorder')).toBeUndefined()
    expect(wrapper.emitted('select')).toBeUndefined()
  })

  const labels = (wrapper: Wrapper) => wrapper.findAll('.sort label').map((label) => label.text())
  const checked = (wrapper: Wrapper) =>
    wrapper
      .findAll<HTMLInputElement>('.sort input')
      .filter(({ element }) => element.checked)
      .map(({ element }) => element.value)

  test('sorts by suit or rank without a custom order', async () => {
    const store = useVsComputerStore()
    const wrapper = mountHand()

    expect(labels(wrapper)).toEqual(['By suit', 'By rank'])
    expect(checked(wrapper)).toEqual(['suit'])

    await wrapper.get('.sort input[value="rank"]').setValue()

    expect(store.sortMode).toBe('rank')
    expect(checked(wrapper)).toEqual(['rank'])
  })

  test('offers your own order once there is one', async () => {
    const store = useVsComputerStore()
    store.setCustomOrder([12, 11, 10])
    const wrapper = mountHand()

    expect(labels(wrapper)).toEqual(['By suit', 'By rank', 'Your order'])

    await wrapper.get('.sort input[value="custom"]').setValue()

    expect(store.sortMode).toBe('custom')
  })
})
