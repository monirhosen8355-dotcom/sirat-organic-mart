import { describe, expect, it } from 'vitest'
import { normalizeBangladeshiPhone } from './bangladeshiPhone'

describe('normalizeBangladeshiPhone', () => {
  it.each([
    ['01712345678', '01712345678'],
    ['8801712345678', '01712345678'],
    ['+8801712345678', '01712345678'],
  ])('normalizes %s', (input, expected) => {
    expect(normalizeBangladeshiPhone(input)).toBe(expected)
  })

  it.each([
    '0171234567',
    '01212345678',
    '017123456789',
    '+8701712345678',
    '017 12345678',
  ])('rejects invalid phone %s', (input) => {
    expect(normalizeBangladeshiPhone(input)).toBeNull()
  })
})
