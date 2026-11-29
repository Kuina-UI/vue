import { afterEach, describe, expect, it, vi } from 'vitest'
import { type App, createApp, defineComponent, nextTick, ref } from 'vue'
import { usePageScrollLock } from './usePageScrollLock'

const mountedApps: App[] = []

function mountScrollLock(initiallyLocked: boolean) {
  const isLocked = ref(initiallyLocked)
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp(
    defineComponent({
      setup() {
        usePageScrollLock(isLocked)

        return () => null
      },
    }),
  )
  app.mount(appRoot)
  mountedApps.push(app)

  return { app, isLocked }
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('usePageScrollLock', () => {
  it('keeps the page still until every lock is released', async () => {
    const firstLock = mountScrollLock(true)
    const secondLock = mountScrollLock(true)

    expect(document.documentElement.style.overflow).toBe('hidden')

    firstLock.isLocked.value = false
    await nextTick()

    expect(document.documentElement.style.overflow).toBe('hidden')

    secondLock.app.unmount()
    mountedApps.splice(mountedApps.indexOf(secondLock.app), 1)

    expect(document.documentElement.style.overflow).toBe('')
  })

  it('makes room for the hidden scrollbar so the page does not shift', () => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(window.innerWidth - 15)
    document.body.style.paddingInlineEnd = '8px'

    const { isLocked } = mountScrollLock(true)

    expect(document.body.style.paddingInlineEnd).toBe('23px')

    isLocked.value = false

    return nextTick().then(() => {
      expect(document.body.style.paddingInlineEnd).toBe('8px')
    })
  })
})
