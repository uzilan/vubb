// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import TableArea from '@/components/vs-computer/TableArea.vue'
import type { Series } from '@/game/series'
import { inter } from '@/i18n'

const cards = (codes: string[], from: number) => codes.map((code, i) => ({ id: from + i, code }))

const table: Series[] = [
  { id: 1, owner: 0, kind: 'trio', cards: cards(['h4', 's4', 'c4'], 0), joker: null },
  {
    id: 2,
    owner: 2,
    kind: 'straight',
    cards: cards(['cj', 'cq', 'bj', 'c1'], 10),
    joker: { cardId: 12, rank: 13, suit: 'c' }
  }
]

const mountTable = (props = {}) =>
  mount(TableArea, {
    props: {
      table,
      players: ['Me', 'Anna', 'Bo', 'Cleo'],
      targets: [],
      choosing: null,
      preview: null,
      discardTop: { id: 30, code: 'd7' },
      drawCount: 50,
      discardOffered: false,
      discardActive: false,
      drawActive: false,
      ...props
    },
    global: { plugins: [inter] }
  })

describe('TableArea', () => {
  test('groups the series by owner, the human last, and explains jokers', () => {
    const wrapper = mountTable()

    const rows = wrapper.findAll('.owner-row')
    expect(rows.map((row) => row.find('.owner').text())).toEqual(['Bo', 'You'])
    expect(rows[0].text()).toContain('🃏 = K♣')
    expect(rows[1].text()).not.toContain('🃏')
  })

  test('marks targets and the series being chosen', () => {
    const series = mountTable({ targets: [1], choosing: 2 }).findAll('.series')

    expect(series[1].classes()).toContain('target')
    expect(series[0].classes()).toContain('choosing')
  })

  test('shows a preview as an extra row', () => {
    const preview = [{ kind: 'straight', cards: cards(['d5', 'd6'], 40), jokerLabel: '7♦' }]

    const row = mountTable({ table: [], preview }).find('.preview-row')

    expect(row.find('.owner').text()).toBe('You')
    expect(row.findAll('img')).toHaveLength(2)
    expect(row.text()).toContain('🃏 = 7♦')
    expect(row.find('.joker-note .red').text()).toBe('♦')
  })

  test('emits taps on series and piles', async () => {
    const wrapper = mountTable()

    await wrapper.find('.series').trigger('click')
    await wrapper.find('.draw-pile').trigger('click')
    await wrapper.find('.discard-pile').trigger('click')

    expect(wrapper.emitted('series')).toEqual([[2]])
    expect(wrapper.emitted('drawPile')).toHaveLength(1)
    expect(wrapper.emitted('discardPile')).toHaveLength(1)
  })
})
