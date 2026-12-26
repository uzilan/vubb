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
import Boards from '@/components/boards/Boards.vue'
import VsComputer from '@/components/vs-computer/VsComputer.vue'
import { inter } from '@/i18n'
import { useAuthStore } from '@/stores/AuthStore'
import { usePlayersStore } from '@/stores/PlayersStore'
import { useVsComputerStore } from '@/stores/VsComputerStore'

const mountStart = () =>
  shallowMount(Start, {
    global: {
      plugins: [inter],
      stubs: { CButton: false, CFormSelect: false, CFormControlWrapper: false }
    }
  })

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('__BUILD_NUMBER__', '1')
  vi.stubGlobal('__BUILD_DATE__', 'today')
  setActivePinia(createPinia())
  useAuthStore().user = {
    uid: 'u1',
    displayName: 'Alice',
    email: 'uzi.landsmann@gmail.com'
  } as User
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
    useAuthStore().user = { ...useAuthStore().user!, displayName: null } as User
    const wrapper = mountStart()

    await wrapper.get('.play-vs').trigger('click')

    expect(useVsComputerStore().game!.players[0].name).toBe('Du')
  })

  test('falls back to a translated name with an empty display name', async () => {
    useAuthStore().user = { ...useAuthStore().user!, displayName: '' } as User
    const wrapper = mountStart()

    await wrapper.get('.play-vs').trigger('click')

    expect(useVsComputerStore().game!.players[0].name).toBe('You')
  })

  test('offers to resume a saved game while a tracker game is in progress', () => {
    const playersStore = usePlayersStore()
    playersStore.initPlayers()
    playersStore.confirmNames()
    useVsComputerStore().start('Alice')
    const before = JSON.stringify(playersStore.$state)

    const wrapper = mountStart()

    expect(wrapper.findComponent(Boards).exists()).toBe(true)
    expect(wrapper.find('c-header-stub').exists()).toBe(true)
    expect(wrapper.findComponent(VsComputer).exists()).toBe(false)
    expect(wrapper.get('.play-vs').text()).toBe('Resume vs computer')
    expect(JSON.stringify(playersStore.$state)).toBe(before)
  })

  test('goes back without quitting and resumes the same game', async () => {
    const vsStore = useVsComputerStore()
    const wrapper = mountStart()
    await wrapper.get('.play-vs').trigger('click')
    const game = vsStore.game

    wrapper.findComponent(VsComputer).vm.$emit('back')
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent(VsComputer).exists()).toBe(false)
    expect(wrapper.find('c-header-stub').exists()).toBe(true)
    expect(vsStore.game).toBe(game)

    await wrapper.get('.play-vs').trigger('click')

    expect(wrapper.findComponent(VsComputer).exists()).toBe(true)
    expect(vsStore.game).toBe(game)
  })

  test('starts a game with the chosen number of computer players', async () => {
    const wrapper = mountStart()

    await wrapper.get('select.vs-computers').setValue('6')
    await wrapper.get('.play-vs').trigger('click')

    expect(useVsComputerStore().game!.players).toHaveLength(7)
  })

  test('hides the computer count while a game is saved', () => {
    useVsComputerStore().start('Alice', 5)

    const wrapper = mountStart()

    expect(wrapper.find('select.vs-computers').exists()).toBe(false)
    expect(wrapper.get('.play-vs').text()).toBe('Resume vs computer')
  })

  test('is not offered to other accounts', () => {
    useAuthStore().user = { uid: 'u2', displayName: 'Bob', email: 'bob@example.com' } as User
    useVsComputerStore().start('Bob')

    const wrapper = mountStart()

    expect(wrapper.find('.play-vs').exists()).toBe(false)
    expect(wrapper.find('vs-computer-stub').exists()).toBe(false)
  })

  test('keeps a saved game hidden until signed in', () => {
    useVsComputerStore().start('Alice')
    useAuthStore().user = null

    const wrapper = mountStart()

    expect(wrapper.find('vs-computer-stub').exists()).toBe(false)
    expect(wrapper.find('c-header-stub').exists()).toBe(true)
  })
})
