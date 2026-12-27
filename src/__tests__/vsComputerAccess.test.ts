import { describe, expect, test } from 'vitest'
import { canPlayVsComputer } from '@/vsComputerAccess'

describe('canPlayVsComputer', () => {
  test('allows a listed account, whatever the letter case', () => {
    expect(canPlayVsComputer('uzi.landsmann@gmail.com')).toBe(true)
    expect(canPlayVsComputer('Uzi.Landsmann@Gmail.com')).toBe(true)
  })

  test('refuses other accounts and a missing email', () => {
    expect(canPlayVsComputer('bob@example.com')).toBe(false)
    expect(canPlayVsComputer('')).toBe(false)
    expect(canPlayVsComputer(null)).toBe(false)
    expect(canPlayVsComputer(undefined)).toBe(false)
  })
})
