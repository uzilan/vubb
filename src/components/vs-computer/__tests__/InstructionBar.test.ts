// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import InstructionBar from '@/components/vs-computer/InstructionBar.vue'

const slots = { default: '<button>Buy</button>' }

describe('InstructionBar', () => {
  test('shows the text and the buttons', () => {
    const wrapper = mount(InstructionBar, { props: { text: 'Buy 7♣?' }, slots })

    expect(wrapper.find('.buy-bar b').text()).toBe('Buy 7♣?')
    expect(wrapper.find('.bar-buttons button').exists()).toBe(true)
  })

  test('shows the suits in red and black', () => {
    const wrapper = mount(InstructionBar, { props: { text: 'Buy K♥ or 7♦, not 2♣?' }, slots })

    expect(wrapper.find('.buy-bar b').text()).toBe('Buy K♥ or 7♦, not 2♣?')
    expect(wrapper.findAll('.red').map((red) => red.text())).toEqual(['♥', '♦'])
    expect(wrapper.findAll('.black').map((black) => black.text())).toEqual(['♣'])
  })

  test('is hidden but keeps its space without a text', () => {
    const wrapper = mount(InstructionBar, { props: { text: '' }, slots })

    expect(wrapper.find('.buy-bar').classes()).toContain('hidden')
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
