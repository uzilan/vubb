// @vitest-environment jsdom
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'

vi.mock('firebase/compat/app', () => ({
  default: { firestore: vi.fn() }
}))

import GameSaved from '@/components/GameSaved.vue'
import { useGamesStore } from '@/stores/GamesStore'

const globalStubs = {
  global: {
    mocks: { $t: (key: string) => key }
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('GameSaved toast', () => {
  test('is hidden when showSaved is false', async () => {
    const wrapper = mount(GameSaved, globalStubs)
    await flushPromises()

    expect(wrapper.text()).not.toContain('message.saved')
  })

  test('shows the saved message with a single OK button when showSaved is true', async () => {
    useGamesStore().showSaved = true

    const wrapper = mount(GameSaved, globalStubs)
    await flushPromises()

    expect(wrapper.text()).toContain('message.saved')
    const buttons = wrapper.findAll('button')
    expect(buttons).toHaveLength(1)
    expect(buttons[0].text()).toBe('message.ok')
  })

  test('clicking OK clears showSaved', async () => {
    const store = useGamesStore()
    store.showSaved = true
    const wrapper = mount(GameSaved, globalStubs)
    await flushPromises()

    await wrapper.get('button').trigger('click')

    expect(store.showSaved).toBe(false)
  })
})
