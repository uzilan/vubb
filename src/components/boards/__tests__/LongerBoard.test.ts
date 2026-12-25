// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import LongerBoard from '@/components/boards/LongerBoard.vue'
import { usePlayersStore } from '@/stores/PlayersStore'

const globalStubs = {
  global: {
    mocks: { $t: (key: string) => key }
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('sum column', () => {
  test('shows the total of a player\'s longerPoints', () => {
    const store = usePlayersStore()
    store.numberOfPlayers = 1
    store.initPlayers()
    store.players[0].name = 'Alice'
    store.players[0].longerPoints = new Array(13).fill(0)
    store.players[0].longerPoints[0] = 4
    store.players[0].longerPoints[1] = 5

    const wrapper = mount(LongerBoard, globalStubs)

    expect(wrapper.get('.sum').text()).toBe('9')
  })
})

describe('column locking', () => {
  const columnDisabled = (wrapper: ReturnType<typeof mount>, column: number) =>
    wrapper.findAll('tbody tr')[0].findAll('input')[column].attributes('disabled') !== undefined

  test('only the first column is editable when no set has been played', () => {
    const store = usePlayersStore()
    store.numberOfPlayers = 2
    store.initPlayers()

    const wrapper = mount(LongerBoard, globalStubs)

    expect(columnDisabled(wrapper, 0)).toBe(false)
    expect(columnDisabled(wrapper, 1)).toBe(true)
    expect(columnDisabled(wrapper, 12)).toBe(true)
  })

  test('the next column unlocks once the current column has a result', async () => {
    const store = usePlayersStore()
    store.numberOfPlayers = 2
    store.initPlayers()

    const wrapper = mount(LongerBoard, globalStubs)
    store.players[1].longerPoints[0] = 10
    await wrapper.vm.$nextTick()

    expect(columnDisabled(wrapper, 0)).toBe(false)
    expect(columnDisabled(wrapper, 1)).toBe(false)
    expect(columnDisabled(wrapper, 2)).toBe(true)
  })
})
