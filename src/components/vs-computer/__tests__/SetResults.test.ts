// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'

vi.mock('firebase/compat/app', () => ({
  default: { firestore: vi.fn() }
}))

import SetResults from '@/components/vs-computer/SetResults.vue'
import { mulberry32 } from '@/game/cards'
import { newGame } from '@/game/state'
import { inter } from '@/i18n'
import { useVsComputerStore } from '@/stores/VsComputerStore'

function mountIn(kind: 'setOver' | 'gameOver', totals: number[]) {
  const store = useVsComputerStore()
  const game = newGame(['Me', 'Anna', 'Bo', 'Cleo'], mulberry32(1))
  store.game = {
    ...game,
    phase: { kind },
    players: game.players.map((player, seat) => ({ ...player, scores: [totals[seat]] }))
  }
  const spies = {
    nextSet: vi.spyOn(store, 'nextSet'),
    start: vi.spyOn(store, 'start'),
    quit: vi.spyOn(store, 'quit')
  }
  const wrapper = mount(SetResults, { global: { plugins: [inter] } })
  return { wrapper, ...spies }
}

const button = (wrapper: ReturnType<typeof mountIn>['wrapper'], text: string) =>
  wrapper.findAll('button').find((found) => found.text() === text)

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
})

afterEach(() => {
  useVsComputerStore().quit()
  vi.useRealTimers()
})

describe('SetResults', () => {
  test('shows the totals and moves on to the next set', async () => {
    const { wrapper, nextSet } = mountIn('setOver', [0, 35, 60, 5])

    expect(wrapper.findAll('tbody tr')).toHaveLength(4)
    expect(wrapper.findAll('tbody .sum-col').map((cell) => cell.text())).toEqual([
      '0',
      '35',
      '60',
      '5'
    ])
    expect(wrapper.find('.winner').exists()).toBe(false)
    await button(wrapper, 'Next set')!.trigger('click')

    expect(nextSet).toHaveBeenCalledOnce()
  })

  test('can go back or ask to quit between sets', async () => {
    const { wrapper, quit } = mountIn('setOver', [0, 35, 60, 5])

    await button(wrapper, 'Back')!.trigger('click')
    await button(wrapper, 'Quit game')!.trigger('click')

    expect(wrapper.emitted('back')).toHaveLength(1)
    expect(wrapper.emitted('quit')).toHaveLength(1)
    expect(quit).not.toHaveBeenCalled()
  })

  test('names everyone sharing the lowest total as winners', () => {
    const { wrapper } = mountIn('gameOver', [40, 120, 40, 200])

    expect(wrapper.findAll('.winner').map((line) => line.text())).toEqual(['Me wins!', 'Bo wins!'])
    expect(button(wrapper, 'Next set')).toBeUndefined()
  })

  test('plays again under the same name with the same number of computers', async () => {
    const { wrapper, start } = mountIn('gameOver', [40, 120, 40, 200])

    await button(wrapper, 'Play again')!.trigger('click')

    expect(start).toHaveBeenCalledWith('Me', 3)
  })

  test('goes back by quitting', async () => {
    const { wrapper, quit } = mountIn('gameOver', [40, 120, 40, 200])

    await button(wrapper, 'Back')!.trigger('click')

    expect(quit).toHaveBeenCalledOnce()
  })
})
