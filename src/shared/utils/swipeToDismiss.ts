export type SwipeEdge = 'start' | 'end' | 'top' | 'bottom'

export interface SwipePoint {
  x: number
  y: number
}

const dismissedPanelShare = 0.35
const flickSpeed = 0.5
const flickDistance = 24

export function isVerticalSwipeEdge(swipeEdge: SwipeEdge) {
  return swipeEdge === 'top' || swipeEdge === 'bottom'
}

function closesTowardTheRight(swipeEdge: SwipeEdge, isRightToLeft: boolean) {
  return (swipeEdge === 'end') !== isRightToLeft
}

/** Measure how far a pointer moved toward the edge a panel closes to, and across that direction. */
export function measureSwipe(
  swipeEdge: SwipeEdge,
  isRightToLeft: boolean,
  startPoint: SwipePoint,
  currentPoint: SwipePoint,
) {
  const horizontalMove = currentPoint.x - startPoint.x
  const verticalMove = currentPoint.y - startPoint.y

  if (isVerticalSwipeEdge(swipeEdge)) {
    const closingMove = swipeEdge === 'bottom' ? verticalMove : -verticalMove

    return { closingDistance: Math.max(0, closingMove), crossDistance: Math.abs(horizontalMove) }
  }

  const closingMove = closesTowardTheRight(swipeEdge, isRightToLeft) ? horizontalMove : -horizontalMove

  return { closingDistance: Math.max(0, closingMove), crossDistance: Math.abs(verticalMove) }
}

/** Tell whether a swipe went far enough, or fast enough, to close the panel. */
export function shouldDismissAfterSwipe(closingDistance: number, panelSize: number, swipeDuration: number) {
  const swipeSpeed = swipeDuration > 0 ? closingDistance / swipeDuration : 0

  return (
    closingDistance > panelSize * dismissedPanelShare || (swipeSpeed > flickSpeed && closingDistance > flickDistance)
  )
}

/** Write the transform that moves a panel by a distance toward its closing edge. */
export function createSwipeTransform(swipeEdge: SwipeEdge, isRightToLeft: boolean, closingDistance: number) {
  if (swipeEdge === 'bottom') return `translateY(${closingDistance}px)`
  if (swipeEdge === 'top') return `translateY(${-closingDistance}px)`

  return `translateX(${closesTowardTheRight(swipeEdge, isRightToLeft) ? closingDistance : -closingDistance}px)`
}
