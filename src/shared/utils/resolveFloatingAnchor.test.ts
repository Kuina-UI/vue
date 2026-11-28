import { describe, expect, it } from 'vitest'
import { isFloatingPoint, resolveFloatingAnchor } from './resolveFloatingAnchor'

describe('resolveFloatingAnchor', () => {
  it('turns a point into an empty box at that point', () => {
    const pointAnchor = resolveFloatingAnchor({ x: 120, y: 80 })

    expect(pointAnchor.getBoundingClientRect()).toEqual({ x: 120, y: 80, width: 0, height: 0 })
  })

  it('keeps elements and virtual anchors as they are', () => {
    const anchorElement = document.createElement('div')
    const virtualAnchor = { getBoundingClientRect: () => ({ x: 0, y: 0, width: 10, height: 10 }) }

    expect(resolveFloatingAnchor(anchorElement)).toBe(anchorElement)
    expect(resolveFloatingAnchor(virtualAnchor)).toBe(virtualAnchor)
    expect(isFloatingPoint({ x: 0, y: 0 })).toBe(true)
    expect(isFloatingPoint(anchorElement)).toBe(false)
  })
})
