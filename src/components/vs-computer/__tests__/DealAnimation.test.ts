// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('firebase/compat/app', () => ({
  default: { firestore: vi.fn() }
}))

import VsComputer from '@/components/vs-computer/VsComputer.vue'
import { inter } from '@/i18n'
import { useVsComputerStore } from '@/stores/VsComputerStore'

function mountDeal() {
  const store = useVsComputerStore()
  store.start('Me')
  // the user gets the first card, and would be first to draw
  store.game!.dealer = 3
  store.game!.current = 0
  const wrapper = mount(VsComputer, { global: { plugins: [inter] } })
  return { store, wrapper }
}

type Wrapper = ReturnType<typeof mountDeal>['wrapper']

const counts = (wrapper: Wrapper) =>
  wrapper.findAll('.opp-count').map((count) => parseInt(count.text()))
const shown = (wrapper: Wrapper) => wrapper.findAll('.hand-card:not(.undealt)').length

async function advance(ms: number) {
  vi.advanceTimersByTime(ms)
  await nextTick()
}

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
})

afterEach(() => {
  useVsComputerStore().quit()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('DealAnimation', () => {
  test('starts with empty hands and nobody to act', () => {
    const { wrapper } = mountDeal()

    expect(counts(wrapper)).toEqual([0, 0, 0, 0])
    expect(shown(wrapper)).toBe(0)
    expect(wrapper.find('.status').text()).toBe('Dealing…')
    expect(wrapper.find('.discard-pile img').exists()).toBe(false)
    expect(wrapper.find('.is-current').exists()).toBe(false)
    expect(wrapper.find('.pile.active').exists()).toBe(false)
  })

  test('deals round the table, starting after the dealer', async () => {
    const { wrapper } = mountDeal()

    // cards land from 320 ms on, 53 ms apart
    await advance(330)
    expect(wrapper.findAll('.flying-card').length).toBeGreaterThan(0)
    expect(counts(wrapper)).toEqual([1, 0, 0, 0])
    expect(shown(wrapper)).toBe(1)

    await advance(53 * 4)
    expect(counts(wrapper)).toEqual([2, 1, 1, 1])
  })

  test('turns up the discard last, and play begins after 2 seconds', async () => {
    const { store, wrapper } = mountDeal()

    await advance(1800)
    expect(counts(wrapper)).toEqual([7, 7, 7, 7])
    expect(wrapper.find('.discard-pile img').exists()).toBe(true)
    expect(store.dealing).toBe(true)

    await advance(200)
    expect(store.dealing).toBe(false)
    expect(wrapper.find('.deal').exists()).toBe(false)
    expect(wrapper.findAll('.pile.active')).toHaveLength(2)
  })

  test('a tap skips to the end', async () => {
    const { store, wrapper } = mountDeal()
    await advance(500)

    await wrapper.find('.deal').trigger('click')

    expect(store.dealing).toBe(false)
    expect(counts(wrapper)).toEqual([7, 7, 7, 7])
    expect(shown(wrapper)).toBe(7)
    expect(vi.getTimerCount()).toBe(0)
  })

  test('is not shown with reduced motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const { store, wrapper } = mountDeal()
    await nextTick()

    expect(store.dealing).toBe(false)
    expect(wrapper.find('.deal').exists()).toBe(false)
  })
})
