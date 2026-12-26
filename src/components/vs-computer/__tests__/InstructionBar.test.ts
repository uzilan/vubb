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

  test('is empty without a text', () => {
    const wrapper = mount(InstructionBar, { props: { text: '' }, slots })

    expect(wrapper.find('.buy-bar').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
