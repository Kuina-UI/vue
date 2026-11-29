import { type MaybeRefOrGetter, onBeforeUnmount, type Ref, toValue } from 'vue'
import {
  createSwipeTransform,
  isVerticalSwipeEdge,
  measureSwipe,
  shouldDismissAfterSwipe,
  type SwipeEdge,
  type SwipePoint,
} from '../utils/swipeToDismiss'

export interface SwipeToDismissOptions {
  panelElement: Readonly<Ref<HTMLElement | null>>
  swipeEdge: MaybeRefOrGetter<SwipeEdge>
  isEnabled: MaybeRefOrGetter<boolean>
  onDismiss: () => void
}

const swipeStartDistance = 6
const swipeBackDuration = 200
const textEntrySelector = 'input, textarea, select, [contenteditable="true"]'

function isInScrolledArea(pressedElement: Element, panelElement: HTMLElement, swipeEdge: SwipeEdge) {
  for (
    let ancestor: Element | null = pressedElement;
    ancestor && ancestor !== panelElement;
    ancestor = ancestor.parentElement
  ) {
    if (isVerticalSwipeEdge(swipeEdge) ? ancestor.scrollTop > 0 : ancestor.scrollLeft !== 0) return true
  }

  return false
}

/** Let a pointer drag a panel toward its edge, closing it past a distance or on a flick, and sliding it back otherwise. */
export function useSwipeToDismiss(swipeOptions: SwipeToDismissOptions) {
  let swipeStartPoint: SwipePoint | undefined
  let swipeStartTime = 0
  let closingDistance = 0
  let isSwiping = false

  function readSwipeContext() {
    const panelElement = swipeOptions.panelElement.value
    const swipeEdge = toValue(swipeOptions.swipeEdge)

    return panelElement
      ? { panelElement, swipeEdge, isRightToLeft: getComputedStyle(panelElement).direction === 'rtl' }
      : undefined
  }

  function slidePanelBack(panelElement: HTMLElement) {
    panelElement.style.transition = `transform ${swipeBackDuration}ms cubic-bezier(0.19, 1, 0.22, 1)`
    panelElement.style.transform = ''
    setTimeout(() => {
      panelElement.style.transition = ''
    }, swipeBackDuration)
  }

  function preventClickAfterSwipe(clickEvent: MouseEvent) {
    clickEvent.preventDefault()
    clickEvent.stopPropagation()
  }

  function followSwipe(pointerEvent: PointerEvent) {
    const swipeContext = readSwipeContext()

    if (!swipeContext || !swipeStartPoint) return

    const swipeMeasure = measureSwipe(swipeContext.swipeEdge, swipeContext.isRightToLeft, swipeStartPoint, {
      x: pointerEvent.clientX,
      y: pointerEvent.clientY,
    })

    if (!isSwiping) {
      if (
        (swipeMeasure.crossDistance > swipeStartDistance &&
          swipeMeasure.crossDistance > swipeMeasure.closingDistance) ||
        window.getSelection()?.toString()
      ) {
        stopSwipe()
        return
      }

      if (swipeMeasure.closingDistance < swipeStartDistance) return

      isSwiping = true
      swipeContext.panelElement.style.transition = 'none'
    }

    closingDistance = swipeMeasure.closingDistance
    swipeContext.panelElement.style.transform = createSwipeTransform(
      swipeContext.swipeEdge,
      swipeContext.isRightToLeft,
      closingDistance,
    )
  }

  function endSwipe() {
    const swipeContext = readSwipeContext()
    const hasSwiped = isSwiping

    stopSwipe()

    if (!swipeContext || !hasSwiped) return

    window.addEventListener('click', preventClickAfterSwipe, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', preventClickAfterSwipe, { capture: true }), 0)

    const panelBox = swipeContext.panelElement.getBoundingClientRect()
    const panelSize = isVerticalSwipeEdge(swipeContext.swipeEdge) ? panelBox.height : panelBox.width

    if (shouldDismissAfterSwipe(closingDistance, panelSize, performance.now() - swipeStartTime)) {
      swipeContext.panelElement.style.transition = ''
      swipeOptions.onDismiss()
      return
    }

    slidePanelBack(swipeContext.panelElement)
  }

  function cancelSwipe() {
    const swipeContext = readSwipeContext()
    const hasSwiped = isSwiping

    stopSwipe()

    if (swipeContext && hasSwiped) slidePanelBack(swipeContext.panelElement)
  }

  function stopSwipe() {
    window.removeEventListener('pointermove', followSwipe)
    window.removeEventListener('pointerup', endSwipe)
    window.removeEventListener('pointercancel', cancelSwipe)
    swipeStartPoint = undefined
    isSwiping = false
  }

  function startSwipe(pointerEvent: PointerEvent) {
    const swipeContext = readSwipeContext()
    const pressedElement = pointerEvent.target

    if (!toValue(swipeOptions.isEnabled) || !swipeContext || pointerEvent.button !== 0) return
    if (!(pressedElement instanceof Element) || pressedElement.closest(textEntrySelector)) return
    if (isInScrolledArea(pressedElement, swipeContext.panelElement, swipeContext.swipeEdge)) return

    stopSwipe()
    swipeStartPoint = { x: pointerEvent.clientX, y: pointerEvent.clientY }
    swipeStartTime = performance.now()
    closingDistance = 0
    window.addEventListener('pointermove', followSwipe)
    window.addEventListener('pointerup', endSwipe)
    window.addEventListener('pointercancel', cancelSwipe)
  }

  onBeforeUnmount(stopSwipe)

  return { startSwipe }
}
