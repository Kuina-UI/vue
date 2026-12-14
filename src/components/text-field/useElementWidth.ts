import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

/** Track the layout width of an element, undefined until the browser has rendered it. */
export function useElementWidth(measuredElement: Readonly<Ref<HTMLElement | null>>) {
  const elementWidth = ref<number>()
  let elementResizeObserver: ResizeObserver | undefined

  function measureElementWidth() {
    elementWidth.value = measuredElement.value?.offsetWidth
  }

  watch(
    measuredElement,
    (nextElement) => {
      elementResizeObserver?.disconnect()
      measureElementWidth()

      if (!nextElement || typeof ResizeObserver === 'undefined') return

      elementResizeObserver ??= new ResizeObserver(measureElementWidth)
      elementResizeObserver.observe(nextElement)
    },
    { flush: 'post' },
  )

  onBeforeUnmount(() => elementResizeObserver?.disconnect())

  return elementWidth
}
