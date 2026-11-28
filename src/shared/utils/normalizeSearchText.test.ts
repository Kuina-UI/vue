import { describe, expect, it } from 'vitest'
import { normalizeSearchText } from './normalizeSearchText'

describe('normalizeSearchText', () => {
  it('drops accents, case and surrounding spaces', () => {
    expect(normalizeSearchText('  Café Crème ')).toBe('cafe creme')
    expect(normalizeSearchText('ÉLAN')).toBe('elan')
  })
})
