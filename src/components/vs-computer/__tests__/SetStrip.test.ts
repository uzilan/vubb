// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import SetStrip from '@/components/vs-computer/SetStrip.vue'

describe('SetStrip', () => {
  test('dims the finished sets and marks the current one', () => {
    const chips = mount(SetStrip, { props: { setIndex: 2 } }).findAll('.set-chip')

    expect(chips).toHaveLength(7)
    expect(chips.filter((chip) => chip.classes('done'))).toHaveLength(2)
    expect(chips[2].classes()).toContain('current')
    expect(chips[2].findAll('svg')).toHaveLength(2)
    expect(chips[6].findAll('svg')).toHaveLength(3)
  })
})
