// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import Opponents from '@/components/vs-computer/Opponents.vue'
import { inter } from '@/i18n'

const players = ['Me', 'Anna', 'Bo', 'Cleo'].map((name, i) => ({ name, handCount: i + 5 }))

describe('Opponents', () => {
  test('shows the three computers and highlights the actor', () => {
    const wrapper = mount(Opponents, {
      props: { players, actor: 2 },
      global: { plugins: [inter] }
    })

    const seats = wrapper.findAll('.opponent')
    expect(seats.map((seat) => seat.find('.opp-name').text())).toEqual(['Anna', 'Bo', 'Cleo'])
    expect(seats[0].text()).toContain('6 cards')
    expect(seats.map((seat) => seat.classes('is-current'))).toEqual([false, true, false])
    expect(wrapper.text()).not.toContain('✓')
  })
})
