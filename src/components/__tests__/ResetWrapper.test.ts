// @vitest-environment jsdom
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import type { User } from '@firebase/auth'

vi.mock('firebase/compat/app', () => ({
  default: { firestore: vi.fn() }
}))

import ResetWrapper from '@/components/ResetWrapper.vue'
import { useAuthStore } from '@/stores/AuthStore'
import { usePlayersStore } from '@/stores/PlayersStore'

const mountWrapper = () =>
  mount(ResetWrapper, {
    attachTo: document.body,
    global: {
      mocks: { $t: (key: string) => key },
      stubs: { teleport: true, transition: false }
    }
  })

const modalButton = (wrapper: ReturnType<typeof mountWrapper>, text: string) =>
  wrapper.findAll('.modal button').find((b) => b.text() === text)

beforeEach(() => {
  document.body.innerHTML = ''
  setActivePinia(createPinia())
  useAuthStore().user = { uid: 'u1' } as User
  usePlayersStore().players = [{ name: 'Alice', points: [], longerPoints: [] }]
})

describe('ResetWrapper button', () => {
  test('is disabled until there is a game to restart', async () => {
    const store = usePlayersStore()
    store.players = []
    const wrapper = mountWrapper()
    const button = wrapper.get<HTMLButtonElement>('.reset-button')
    expect(button.element.disabled).toBe(true)

    store.players = [{ name: 'Alice', points: [], longerPoints: [] }]
    await flushPromises()

    expect(button.element.disabled).toBe(false)
  })

  test('is hidden when signed out', () => {
    useAuthStore().user = null

    expect(mountWrapper().find('.reset-button').exists()).toBe(false)
  })
})

describe('ResetWrapper confirmation', () => {
  test('opens a confirmation with Cancel and Restart buttons', async () => {
    const wrapper = mountWrapper()
    await wrapper.get('.reset-button').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('message.resetCertainty')
    expect(modalButton(wrapper, 'message.cancel')).toBeDefined()
    expect(modalButton(wrapper, 'message.reset')).toBeDefined()
  })

  test('clicking Restart resets the players', async () => {
    const store = usePlayersStore()
    const wrapper = mountWrapper()
    await wrapper.get('.reset-button').trigger('click')
    await flushPromises()

    await modalButton(wrapper, 'message.reset')!.trigger('click')

    expect(store.players).toHaveLength(0)
  })

  test('clicking Cancel keeps the players', async () => {
    const store = usePlayersStore()
    const wrapper = mountWrapper()
    await wrapper.get('.reset-button').trigger('click')
    await flushPromises()

    await modalButton(wrapper, 'message.cancel')!.trigger('click')

    expect(store.players).toHaveLength(1)
  })
})
