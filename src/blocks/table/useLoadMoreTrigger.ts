import { onBeforeUnmount, onMounted, type Ref, watch } from 'vue'

export interface LoadMoreTriggerOptions {
  sentinelElement: Readonly<Ref<HTMLElement | null>>
  scrollerElement: Readonly<Ref<HTMLElement | null>>
  rowCount: () => number
  isPaused: () => boolean
  scrollAreaKey: () => unknown
  onReachEnd: () => void
}

const loadMoreDistance = '200px'

function hasOwnScrollArea(scrollerElement: HTMLElement) {
  return (
    scrollerElement.scrollHeight > scrollerElement.clientHeight ||
    getComputedStyle(scrollerElement).maxHeight !== 'none'
  )
}

/** Call back once for each row count when the end of the rows comes near, in the table scroll area or the page. */
export function useLoadMoreTrigger(triggerOptions: LoadMoreTriggerOptions) {
  let lastLoadedRowCount: number | undefined
  let sentinelObserver: IntersectionObserver | undefined

  function reachEndIfReady(isSentinelInView: boolean) {
    const rowCount = triggerOptions.rowCount()
    const hasNewRows = rowCount > 0 && rowCount !== lastLoadedRowCount

    if (!isSentinelInView || triggerOptions.isPaused() || !hasNewRows) return

    lastLoadedRowCount = rowCount
    triggerOptions.onReachEnd()
  }

  function observeSentinel() {
    sentinelObserver?.disconnect()

    const sentinelElement = triggerOptions.sentinelElement.value
    const scrollerElement = triggerOptions.scrollerElement.value

    if (!sentinelElement || !scrollerElement || typeof IntersectionObserver === 'undefined') return

    sentinelObserver = new IntersectionObserver(
      ([sentinelEntry]) => reachEndIfReady(Boolean(sentinelEntry?.isIntersecting)),
      {
        root: hasOwnScrollArea(scrollerElement) ? scrollerElement : null,
        rootMargin: `0px 0px ${loadMoreDistance} 0px`,
      },
    )
    sentinelObserver.observe(sentinelElement)
  }

  onMounted(() => {
    observeSentinel()
    watch([triggerOptions.rowCount, triggerOptions.isPaused, triggerOptions.scrollAreaKey], observeSentinel, {
      flush: 'post',
    })
  })

  onBeforeUnmount(() => {
    sentinelObserver?.disconnect()
  })
}
