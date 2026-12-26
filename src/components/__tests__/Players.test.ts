// @vitest-environment jsdom
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'

vi.mock('firebase/compat/app', () => ({
  default: { firestore: vi.fn() }
}))

import Players from '@/components/Players.vue'
import { usePlayersStore } from '@/stores/PlayersStore'

const mountPlayers = () =>
  mount(Players, {
    global: { mocks: { $t: (key: string) => key } }
  })

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('Players', () => {
  test('slider allows 3 to 8 players', () => {
    const slider = mountPlayers().get('input[type="range"]')

    expect(slider.attributes('min')).toBe('3')
    expect(slider.attributes('max')).toBe('8')
  })

  test('scale starts at 3', () => {
    const labels = mountPlayers()
      .findAll('.scale span')
      .map((s) => s.text())

    expect(labels).toEqual(['3', '4', '5', '6', '7', '8'])
  })

  test('Start asks the parent to start a game', async () => {
    const wrapper = mountPlayers()

    await wrapper.get('button').trigger('click')

    expect(wrapper.emitted('start')).toHaveLength(1)
    expect(usePlayersStore().players).toHaveLength(0)
  })

  test('resets a stored count below 3 to 4', () => {
    usePlayersStore().numberOfPlayers = 2
    mountPlayers()

    expect(usePlayersStore().numberOfPlayers).toBe(4)
  })
})
