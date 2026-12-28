// @vitest-environment jsdom
import { describe, expect, test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import GameStats from '@/components/stats/game-stats/GameStats.vue'
import { inter } from '@/i18n'
import { useGamesStore } from '@/stores/GamesStore'

vi.mock('firebase/compat/app', () => ({ default: {} }))
vi.mock('@coreui/vue-chartjs', () => ({
  CChart: { name: 'CChart', props: ['type', 'options', 'data'], template: '<div />' }
}))

const mountWithDates = (dates: string[]) => {
  const pinia = createPinia()
  setActivePinia(pinia)
  useGamesStore().games = dates.map((date) => ({
    playerNames: ['Alice'],
    rows: [{ player: 'Alice', ss: 0, sl: 0, ll: 0, sss: 0, ssl: 0, sll: 0, lll: 0, sum: 0 }],
    winner: { name: 'Alice', points: 0 },
    date,
    savedBy: 'tester'
  }))
  const wrapper = mount(GameStats, { global: { plugins: [pinia, inter] } })
  const card = wrapper.find('[data-test="calendar"]')
  return {
    select: card.find('select'),
    chart: () => card.findComponent({ name: 'CChart' }).props('data')
  }
}

describe('calendar overview', () => {
  const dates = ['2024-03-01', '2025-01-05', '2026-01-05', '2026-01-20', '2026-02-10']

  test('offers all years, then each year with games, latest first', () => {
    const { select } = mountWithDates(dates)

    expect(select.findAll('option').map((o) => o.element.value)).toEqual(['all', '2026', '2025', '2024'])
  })

  test('shows the latest year by default', () => {
    const { chart } = mountWithDates(dates)

    expect(chart().labels).toEqual(['Jan (2)', 'Feb (1)'])
    expect(chart().datasets[0].data).toEqual([2, 1])
  })

  test('shows the chosen year, or one total per year for all years', async () => {
    const { select, chart } = mountWithDates(dates)

    await select.setValue('2024')
    expect(chart().labels).toEqual(['Mar (1)'])

    await select.setValue('all')
    expect(chart().labels).toEqual(['2024 (1)', '2025 (1)', '2026 (3)'])
    expect(chart().datasets[0].data).toEqual([1, 1, 3])
  })
})
