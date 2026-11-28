import { describe, expect, it } from 'vitest'
import { readValueAtPath } from './readValueAtPath'

describe('readValueAtPath', () => {
  it('reads nested values with a dotted path', () => {
    expect(readValueAtPath({ customer: { email: 'avery@example.com' } }, 'customer.email')).toBe('avery@example.com')
  })

  it('returns undefined when a step of the path is missing', () => {
    expect(readValueAtPath({ customer: null }, 'customer.email')).toBeUndefined()
    expect(readValueAtPath(undefined, 'customer')).toBeUndefined()
  })
})
