import { type MaybeRefOrGetter, onMounted, type Ref, toValue, watch } from 'vue'
import { findInitialFocusElement } from '../utils/focusableElements'
import { usePageScrollLock } from './usePageScrollLock'

export interface ModalLayerOptions {
  isOpen: MaybeRefOrGetter<boolean>
  layerElement: Readonly<Ref<HTMLElement | null>>
  panelElement: Readonly<Ref<HTMLElement | null>>
  returnFocusTarget?: () => HTMLElement | undefined
  isPageScrollLocked?: MaybeRefOrGetter<boolean>
}

export const interactiveAboveModalsAttribute = 'data-interactive-above-modals'

const inertHolderCounts = new Map<Element, number>()

function makeEarlierPageLayersInert(layerElement: HTMLElement) {
  const madeInertElements: Element[] = []

  for (let pageLayer = layerElement.previousElementSibling; pageLayer; pageLayer = pageLayer.previousElementSibling) {
    const inertHolderCount = inertHolderCounts.get(pageLayer) ?? 0

    if (pageLayer.hasAttribute(interactiveAboveModalsAttribute)) continue
    if (inertHolderCount === 0 && pageLayer.hasAttribute('inert')) continue

    inertHolderCounts.set(pageLayer, inertHolderCount + 1)
    pageLayer.setAttribute('inert', '')
    madeInertElements.push(pageLayer)
  }

  return madeInertElements
}

function releaseInertPageLayers(madeInertElements: Element[]) {
  for (const pageLayer of madeInertElements) {
    const remainingHolderCount = (inertHolderCounts.get(pageLayer) ?? 1) - 1

    if (remainingHolderCount > 0) {
      inertHolderCounts.set(pageLayer, remainingHolderCount)
      continue
    }

    inertHolderCounts.delete(pageLayer)
    pageLayer.removeAttribute('inert')
  }
}

/** Put an open modal layer above the page: last in the body, the rest inert, the page still, and the focus inside. */
export function useModalLayer(layerOptions: ModalLayerOptions) {
  usePageScrollLock(() => toValue(layerOptions.isPageScrollLocked ?? layerOptions.isOpen))

  onMounted(() => {
    watch(
      () => (toValue(layerOptions.isOpen) ? layerOptions.layerElement.value : null),
      (layerElement, _previousLayerElement, onCleanup) => {
        if (!layerElement) return

        const focusedPageElement =
          document.activeElement instanceof HTMLElement && document.activeElement !== document.body
            ? document.activeElement
            : undefined
        const elementFocusedBeforeOpen = focusedPageElement ?? layerOptions.returnFocusTarget?.()

        if (layerElement.parentElement === document.body) document.body.append(layerElement)

        const madeInertElements = makeEarlierPageLayersInert(layerElement)
        const panelElement = layerOptions.panelElement.value

        if (panelElement) (findInitialFocusElement(panelElement) ?? panelElement).focus({ preventScroll: true })

        onCleanup(() => {
          releaseInertPageLayers(madeInertElements)

          if (elementFocusedBeforeOpen?.isConnected && !elementFocusedBeforeOpen.closest('[inert]')) {
            elementFocusedBeforeOpen.focus({ preventScroll: true })
          }
        })
      },
      { flush: 'post', immediate: true },
    )
  })
}
