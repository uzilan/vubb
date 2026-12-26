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
import Players from '@/components/Players.vue'
import { CFormCheck } from '@coreui/vue/dist/esm/components/form'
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
      stubs: { CButton: false }
    }
  })

const vsRadio = (wrapper: ReturnType<typeof mountStart>) =>
  wrapper.findAllComponents(CFormCheck).find((radio) => radio.props('value') === 'vs-computer')

/** Picks the vs computer radio and presses Start under the player slider. */
async function startVs(wrapper: ReturnType<typeof mountStart>) {
  vsRadio(wrapper)!.vm.$emit('change')
  await wrapper.vm.$nextTick()
  wrapper.findComponent(Players).vm.$emit('start')
  await wrapper.vm.$nextTick()
}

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

    await startVs(wrapper)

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

    await startVs(wrapper)

    expect(useVsComputerStore().game!.players[0].name).toBe('Du')
  })

  test('falls back to a translated name with an empty display name', async () => {
    useAuthStore().user = { ...useAuthStore().user!, displayName: '' } as User
    const wrapper = mountStart()

    await startVs(wrapper)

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
    await startVs(wrapper)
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

  test('uses the player slider for the number of players, the human included', async () => {
    usePlayersStore().numberOfPlayers = 6
    const wrapper = mountStart()

    await startVs(wrapper)

    expect(useVsComputerStore().game!.players).toHaveLength(6)
    expect(usePlayersStore().players).toHaveLength(0)
  })

  test('starts the score tracker when a board type is chosen', async () => {
    const wrapper = mountStart()

    wrapper.findComponent(Players).vm.$emit('start')
    await wrapper.vm.$nextTick()

    expect(usePlayersStore().players).toHaveLength(4)
    expect(useVsComputerStore().game).toBeNull()
  })

  test('comes back to the table after a reload when it was open', () => {
    const vsStore = useVsComputerStore()
    vsStore.start('Alice')
    vsStore.open = true

    const wrapper = mountStart()

    expect(wrapper.findComponent(VsComputer).exists()).toBe(true)
  })

  test('offers to resume a saved game on the welcome screen', () => {
    useVsComputerStore().start('Alice', 5)

    const wrapper = mountStart()

    expect(wrapper.get('.play-vs').text()).toBe('Resume vs computer')
  })

  test('resumes a saved game instead of dealing a new one', async () => {
    const vsStore = useVsComputerStore()
    vsStore.start('Alice', 5)
    const game = vsStore.game
    const wrapper = mountStart()

    await startVs(wrapper)

    expect(vsStore.game).toBe(game)
    expect(wrapper.findComponent(VsComputer).exists()).toBe(true)
  })

  test('is not offered to other accounts', () => {
    useAuthStore().user = { uid: 'u2', displayName: 'Bob', email: 'bob@example.com' } as User
    useVsComputerStore().start('Bob')

    const wrapper = mountStart()

    expect(wrapper.find('.play-vs').exists()).toBe(false)
    expect(vsRadio(wrapper)).toBeUndefined()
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
