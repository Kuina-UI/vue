import { afterEach, describe, expect, it, vi } from 'vitest'
import { warnInDevelopment } from './warnInDevelopment'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('warnInDevelopment', () => {
  it('warns once per message, with the library name', () => {
    const consoleWarning = vi.spyOn(console, 'warn').mockImplementation(() => {})

    warnInDevelopment('Two rows share the id "txn-1".')
    warnInDevelopment('Two rows share the id "txn-1".')

    expect(consoleWarning).toHaveBeenCalledTimes(1)
    expect(consoleWarning).toHaveBeenCalledWith('[Kuina UI] Two rows share the id "txn-1".')
  })
})
