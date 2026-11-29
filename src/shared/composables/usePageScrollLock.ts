import { type MaybeRefOrGetter, onBeforeUnmount, onMounted, toValue, watch } from 'vue'

let pageScrollLockCount = 0
let restoreUnlockedPage: (() => void) | undefined

function lockPageScroll() {
  pageScrollLockCount++

  if (pageScrollLockCount > 1) return

  const pageElement = document.documentElement
  const bodyElement = document.body
  const scrollbarWidth = window.innerWidth - pageElement.clientWidth
  const previousOverflow = pageElement.style.overflow
  const previousPaddingInlineEnd = bodyElement.style.paddingInlineEnd
  const bodyPaddingInlineEnd = Number.parseFloat(getComputedStyle(bodyElement).paddingInlineEnd) || 0

  pageElement.style.overflow = 'hidden'
  if (scrollbarWidth > 0) bodyElement.style.paddingInlineEnd = `${bodyPaddingInlineEnd + scrollbarWidth}px`

  restoreUnlockedPage = () => {
    pageElement.style.overflow = previousOverflow
    bodyElement.style.paddingInlineEnd = previousPaddingInlineEnd
  }
}

function unlockPageScroll() {
  pageScrollLockCount = Math.max(0, pageScrollLockCount - 1)

  if (pageScrollLockCount > 0) return

  restoreUnlockedPage?.()
  restoreUnlockedPage = undefined
}

/** Keep the page from scrolling while the condition holds, counting every open modal and drawer together. */
export function usePageScrollLock(isLocked: MaybeRefOrGetter<boolean>) {
  let holdsPageLock = false

  function updatePageLock(shouldLockPage: boolean) {
    if (shouldLockPage === holdsPageLock) return

    holdsPageLock = shouldLockPage
    if (shouldLockPage) lockPageScroll()
    else unlockPageScroll()
  }

  onMounted(() => {
    watch(() => toValue(isLocked), updatePageLock, { immediate: true })
  })

  onBeforeUnmount(() => updatePageLock(false))
}
