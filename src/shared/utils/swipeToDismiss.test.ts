import { describe, expect, it } from 'vitest'
import { createSwipeTransform, measureSwipe, shouldDismissAfterSwipe } from './swipeToDismiss'

const startPoint = { x: 100, y: 100 }

describe('swipe to dismiss', () => {
  it('measures the move toward the closing edge, whatever the side and the direction of the page', () => {
    expect(measureSwipe('bottom', false, startPoint, { x: 103, y: 160 })).toEqual({
      closingDistance: 60,
      crossDistance: 3,
    })
    expect(measureSwipe('top', false, startPoint, { x: 100, y: 40 }).closingDistance).toBe(60)
    expect(measureSwipe('end', false, startPoint, { x: 160, y: 100 }).closingDistance).toBe(60)
    expect(measureSwipe('end', true, startPoint, { x: 40, y: 100 }).closingDistance).toBe(60)
    expect(measureSwipe('start', false, startPoint, { x: 40, y: 100 }).closingDistance).toBe(60)
    expect(measureSwipe('start', true, startPoint, { x: 160, y: 100 }).closingDistance).toBe(60)
  })

  it('does not move the panel away from its edge', () => {
    expect(measureSwipe('bottom', false, startPoint, { x: 100, y: 40 }).closingDistance).toBe(0)
  })

  it('closes past a third of the panel, or on a quick flick', () => {
    expect(shouldDismissAfterSwipe(150, 400, 600)).toBe(true)
    expect(shouldDismissAfterSwipe(60, 400, 600)).toBe(false)
    expect(shouldDismissAfterSwipe(60, 400, 80)).toBe(true)
    expect(shouldDismissAfterSwipe(12, 400, 10)).toBe(false)
  })

  it('moves the panel toward its edge', () => {
    expect(createSwipeTransform('bottom', false, 30)).toBe('translateY(30px)')
    expect(createSwipeTransform('top', false, 30)).toBe('translateY(-30px)')
    expect(createSwipeTransform('end', false, 30)).toBe('translateX(30px)')
    expect(createSwipeTransform('end', true, 30)).toBe('translateX(-30px)')
    expect(createSwipeTransform('start', false, 30)).toBe('translateX(-30px)')
  })
})
