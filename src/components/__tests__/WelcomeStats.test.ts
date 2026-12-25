// @vitest-environment jsdom
import { beforeEach, describe, expect, test, vi, type Mock } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'

vi.mock('firebase/compat/app', () => ({
  default: { firestore: vi.fn() }
}))

import WelcomeStats from '@/components/WelcomeStats.vue'
import { useGamesStore } from '@/stores/GamesStore'
import type { Game } from '@/models/Game'

const globalStubs = {
  global: {
    mocks: { $t: (key: string) => key }
  }
}

const game = (date: string, winner: string, points: number, sums: number[] = [points]): Game => ({
  playerNames: [winner],
  rows: sums.map((sum, i) => ({
    player: i === 0 ? winner : `Other${i}`,
    ss: 0,
    sl: 0,
    ll: 0,
    sss: 0,
    ssl: 0,
    sll: 0,
    lll: 0,
    sum
  })),
  winner: { name: winner, points },
  date,
  savedBy: 'tester'
})

const rowTexts = (wrapper: ReturnType<typeof mount>, column: string) =>
  wrapper.findAll(`[data-test="${column}"] .stat-row`).map((r) =>
    r
      .findAll('span')
      .map((s) => s.text())
      .join(' ')
  )

let loadGames: Mock<() => Promise<void>>

beforeEach(() => {
  setActivePinia(createPinia())
  loadGames = vi.fn(async () => {})
  useGamesStore().loadGames = loadGames
})

describe('WelcomeStats', () => {
  test('loads games when mounted', () => {
    mount(WelcomeStats, globalStubs)

    expect(loadGames).toHaveBeenCalledOnce()
  })

  test('renders nothing when there are no games', async () => {
    const wrapper = mount(WelcomeStats, globalStubs)
    await flushPromises()

    expect(wrapper.find('.welcome-stats').exists()).toBe(false)
  })

  test('shows the three latest winners with a short day/month date, newest first', async () => {
    useGamesStore().games = [
      game('2026-12-02', 'Anna', 312),
      game('2026-12-24', 'Johan', 287),
      game('2026-11-30', 'Erik', 100),
      game('2026-12-18', 'Anna', 341)
    ]

    const wrapper = mount(WelcomeStats, globalStubs)
    await flushPromises()

    expect(rowTexts(wrapper, 'latest')).toEqual([
      '24/12 Johan 287',
      '18/12 Anna 341',
      '2/12 Anna 312'
    ])
  })

  test('shows the top of the winning league, point league and lowest winning points', async () => {
    useGamesStore().games = [
      game('2026-12-01', 'Anna', 300, [300, 410]),
      game('2026-12-02', 'Anna', 250),
      game('2026-12-03', 'Erik', 198)
    ]

    const wrapper = mount(WelcomeStats, globalStubs)
    await flushPromises()

    expect(rowTexts(wrapper, 'best')).toEqual([
      'message.wins Anna 2',
      'message.highest Other1 410',
      'message.lowest Erik 198'
    ])
  })
})
