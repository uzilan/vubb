// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { shallowMount } from '@vue/test-utils'
import type { User } from '@firebase/auth'

vi.mock('firebase/compat/app', () => ({
  default: {
    firestore: vi.fn(),
    initializeApp: vi.fn(),
    auth: () => ({ onAuthStateChanged: vi.fn() })
  }
}))
vi.mock('firebase/compat/auth', () => ({}))
vi.mock('firebase/compat/firestore', () => ({}))

import Start from '@/components/Start.vue'
import { inter } from '@/i18n'
import { useAuthStore } from '@/stores/AuthStore'
import { useVsComputerStore } from '@/stores/VsComputerStore'

const mountStart = () =>
  shallowMount(Start, {
    global: { plugins: [inter], stubs: { CButton: false } }
  })

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('__BUILD_NUMBER__', '1')
  vi.stubGlobal('__BUILD_DATE__', 'today')
  setActivePinia(createPinia())
  useAuthStore().user = { uid: 'u1', displayName: 'Alice' } as User
})

afterEach(() => {
  useVsComputerStore().quit()
  inter.global.locale = 'en'
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('Start vs computer', () => {
  test('starts a game under the signed in name and shows only the table', async () => {
    const wrapper = mountStart()

    await wrapper.get('.play-vs').trigger('click')

    expect(useVsComputerStore().game!.players[0].name).toBe('Alice')
    expect(wrapper.find('vs-computer-stub').exists()).toBe(true)
    expect(wrapper.find('c-header-stub').exists()).toBe(false)
    expect(wrapper.find('.welcome-logo').exists()).toBe(false)
    expect(wrapper.find('.build-info').exists()).toBe(false)
  })

  test('falls back to a translated name without a display name', async () => {
    inter.global.locale = 'sv'
    useAuthStore().user = { uid: 'u1', displayName: null } as User
    const wrapper = mountStart()

    await wrapper.get('.play-vs').trigger('click')

    expect(useVsComputerStore().game!.players[0].name).toBe('Du')
  })

  test('keeps a saved game hidden until signed in', () => {
    useVsComputerStore().start('Alice')
    useAuthStore().user = null

    const wrapper = mountStart()

    expect(wrapper.find('vs-computer-stub').exists()).toBe(false)
    expect(wrapper.find('c-header-stub').exists()).toBe(true)
  })
})
