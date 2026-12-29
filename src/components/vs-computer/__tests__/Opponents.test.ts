// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import Opponents from '@/components/vs-computer/Opponents.vue'
import { inter } from '@/i18n'

const players = ['Ada Lovelace', 'Anna', 'Bo', 'Cleo'].map((name, i) => ({
  name,
  handCount: i + 5
}))

describe('Opponents', () => {
  test('shows the user by first name, then the computers, each with their icon, and highlights the actor', () => {
    const wrapper = mount(Opponents, {
      props: { players, actor: 2 },
      global: { plugins: [inter] }
    })

    const seats = wrapper.findAll('.opponent')
    expect(seats.map((seat) => seat.find('.opp-name').text())).toEqual([
      'Ada',
      'Anna',
      'Bo',
      'Cleo'
    ])
    expect(seats.map((seat) => seat.find('.player-icon').classes('person'))).toEqual([
      true,
      false,
      false,
      false
    ])
    expect(wrapper.findAll('.player-icon.robot')).toHaveLength(3)
    expect(seats[0].text()).toContain('5 cards')
    expect(seats.map((seat) => seat.classes('is-current'))).toEqual([false, false, true, false])
    expect(wrapper.text()).not.toContain('✓')
  })

  test('counts one card in the singular', () => {
    const counts = [7, 1, 2, 0].map((handCount) => ({ name: 'x', handCount }))
    const wrapper = mount(Opponents, {
      props: { players: counts, actor: null },
      global: { plugins: [inter] }
    })

    expect(wrapper.findAll('.opp-count').map((count) => count.text())).toEqual([
      '7 cards',
      '1 card',
      '2 cards',
      '0 cards'
    ])
  })
})
