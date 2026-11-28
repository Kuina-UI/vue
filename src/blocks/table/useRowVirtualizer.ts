import { computed, onBeforeUnmount, onMounted, onUpdated, type Ref, shallowRef, watch } from 'vue'

export interface RowVirtualizerOptions {
  scrollerElement: Readonly<Ref<HTMLElement | null>>
  tableElement: Readonly<Ref<HTMLTableElement | null>>
  rowCount: () => number
  isEnabled: () => boolean
  estimatedRowHeight: () => number | undefined
}

const defaultEstimatedRowHeight = 45
const overscanRowCount = 6

/** Render only the rows that fit in the scroll area, with spacer heights standing for the others. */
export function useRowVirtualizer(virtualizerOptions: RowVirtualizerOptions) {
  const scrollTop = shallowRef(0)
  const viewportHeight = shallowRef(0)
  const headerHeight = shallowRef(0)
  const measuredRowHeight = shallowRef<number>()
  let scrollerResizeObserver: ResizeObserver | undefined

  const rowHeight = computed(
    () => measuredRowHeight.value ?? virtualizerOptions.estimatedRowHeight() ?? defaultEstimatedRowHeight,
  )

  const shownRowRange = computed(() => {
    const rowCount = virtualizerOptions.rowCount()

    if (!virtualizerOptions.isEnabled()) return { startIndex: 0, endIndex: rowCount }

    const scrolledBodyHeight = Math.max(0, scrollTop.value - headerHeight.value)
    const startIndex = Math.max(0, Math.floor(scrolledBodyHeight / rowHeight.value) - overscanRowCount)
    const endIndex = Math.min(
      rowCount,
      Math.ceil((scrolledBodyHeight + viewportHeight.value) / rowHeight.value) + overscanRowCount,
    )

    return { startIndex, endIndex: Math.max(startIndex, endIndex) }
  })

  const topSpacerHeights = computed(() => {
    const { startIndex } = shownRowRange.value

    if (startIndex === 0) return []

    const spacerHeight = startIndex * rowHeight.value

    return startIndex % 2 === 0 ? [spacerHeight, 0] : [spacerHeight]
  })

  const bottomSpacerHeight = computed(
    () => (virtualizerOptions.rowCount() - shownRowRange.value.endIndex) * rowHeight.value,
  )

  function readScrollPosition() {
    const scrollerElement = virtualizerOptions.scrollerElement.value

    if (!scrollerElement) return

    scrollTop.value = scrollerElement.scrollTop
    viewportHeight.value = scrollerElement.clientHeight
  }

  function measureRows() {
    const tableElement = virtualizerOptions.tableElement.value

    if (!tableElement || !virtualizerOptions.isEnabled()) return

    headerHeight.value = tableElement.querySelector(':scope > thead')?.getBoundingClientRect().height ?? 0

    const renderedRowHeight = tableElement
      .querySelector(':scope > tbody > tr[data-row-key]')
      ?.getBoundingClientRect().height

    if (renderedRowHeight) measuredRowHeight.value = renderedRowHeight
  }

  onMounted(() => {
    watch(
      virtualizerOptions.scrollerElement,
      (scrollerElement, _previousScrollerElement, onCleanup) => {
        if (!scrollerElement) return

        scrollerElement.addEventListener('scroll', readScrollPosition, { passive: true })
        onCleanup(() => scrollerElement.removeEventListener('scroll', readScrollPosition))

        if (typeof ResizeObserver !== 'undefined') {
          scrollerResizeObserver?.disconnect()
          scrollerResizeObserver = new ResizeObserver(readScrollPosition)
          scrollerResizeObserver.observe(scrollerElement)
        }

        readScrollPosition()
      },
      { immediate: true },
    )

    measureRows()
  })

  onUpdated(measureRows)

  onBeforeUnmount(() => {
    scrollerResizeObserver?.disconnect()
  })

  return { shownRowRange, topSpacerHeights, bottomSpacerHeight }
}
