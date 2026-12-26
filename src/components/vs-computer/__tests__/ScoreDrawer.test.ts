// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import ScoreDrawer from '@/components/vs-computer/ScoreDrawer.vue'
import { inter } from '@/i18n'

const players = [
  [0, 10],
  [35, 5],
  [60, 0],
  [5, 5]
].map((scores, i) => ({ name: `P${i}`, scores }))

const mountDrawer = (props = {}) =>
  mount(ScoreDrawer, {
    props: { open: true, players, dealer: 1, setIndex: 2, inProgress: true, ...props },
    global: { plugins: [inter] }
  })

describe('ScoreDrawer', () => {
  test('shows a row per player with sums and the leaders', () => {
    const rows = mountDrawer().findAll('tbody tr')

    expect(rows).toHaveLength(4)
    expect(rows.map((row) => row.find('.sum-col').text())).toEqual(['10', '40', '60', '10'])
    expect(rows.map((row) => row.find('.sum-col').classes('leader'))).toEqual([
      true,
      false,
      false,
      true
    ])
  })

  test('marks the dealer and the set being played', () => {
    const rows = mountDrawer().findAll('tbody tr')

    expect(rows.map((row) => row.find('.dealer-icon').exists())).toEqual([
      false,
      true,
      false,
      false
    ])
    const cells = rows[0].findAll('td')
    expect(cells[4].classes()).toContain('current-set')
    expect(cells[4].text()).toBe('…')
    expect(cells[5].text()).toBe('')
  })

  test('shows no placeholder once the set is over', () => {
    const wrapper = mountDrawer({ setIndex: 1, inProgress: false })

    expect(wrapper.text()).not.toContain('…')
  })

  test('asks to be closed', async () => {
    const wrapper = mountDrawer()

    await wrapper.find('.close').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})
