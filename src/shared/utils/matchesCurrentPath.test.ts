import { describe, expect, it } from 'vitest'
import { matchesCurrentPath } from './matchesCurrentPath'

describe('matchesCurrentPath', () => {
  it('matches the same page, whatever its query, hash or trailing slash', () => {
    expect(matchesCurrentPath('/bills', '/bills')).toBe(true)
    expect(matchesCurrentPath('/bills', '/bills/?status=unpaid#top')).toBe(true)
    expect(matchesCurrentPath('/bills?status=unpaid', '/bills')).toBe(true)
  })

  it('matches the pages below a link, but not the ones that only start alike', () => {
    expect(matchesCurrentPath('/bills', '/bills/2026-11')).toBe(true)
    expect(matchesCurrentPath('/bills', '/billing')).toBe(false)
  })

  it('keeps the home page for the home page only', () => {
    expect(matchesCurrentPath('/', '/')).toBe(true)
    expect(matchesCurrentPath('/', '/bills')).toBe(false)
  })

  it('reads the path of a full current URL and ignores links to other websites', () => {
    expect(matchesCurrentPath('/bills', 'https://app.example.com/bills')).toBe(true)
    expect(matchesCurrentPath('https://example.com/bills', '/bills')).toBe(false)
  })
})
