import { afterEach, describe, expect, it, vi } from 'vitest'
import { type App, createApp, defineComponent, h, shallowRef } from 'vue'
import { useSwipeToDismiss } from './useSwipeToDismiss'

const mountedApps: App[] = []

function mountSwipeablePanel() {
  const onDismiss = vi.fn()
  const panelElement = shallowRef<HTMLElement | null>(null)
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp(
    defineComponent({
      setup() {
        const { startSwipe } = useSwipeToDismiss({ panelElement, swipeEdge: 'bottom', isEnabled: true, onDismiss })

        return () =>
          h('div', { ref: panelElement, onPointerdown: startSwipe }, [
            h('p', { id: 'panel-text' }, 'Filters'),
            h('input', { id: 'panel-input' }),
          ])
      },
    }),
  )
  app.mount(appRoot)
  mountedApps.push(app)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 400, 390, 400))

  return { onDismiss, findPanel: () => panelElement.value!, findText: () => appRoot.querySelector('#panel-text')! }
}

function swipe(pressedElement: Element, points: { x: number; y: number }[]) {
  const [firstPoint, ...nextPoints] = points

  pressedElement.dispatchEvent(
    new PointerEvent('pointerdown', { clientX: firstPoint!.x, clientY: firstPoint!.y, bubbles: true }),
  )
  nextPoints.forEach((nextPoint) =>
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: nextPoint.x, clientY: nextPoint.y })),
  )
  window.dispatchEvent(new PointerEvent('pointerup', { clientX: nextPoints.at(-1)!.x, clientY: nextPoints.at(-1)!.y }))
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('useSwipeToDismiss', () => {
  it('follows the pointer, then closes after a long swipe toward the edge', () => {
    const { onDismiss, findPanel, findText } = mountSwipeablePanel()

    findText().dispatchEvent(new PointerEvent('pointerdown', { clientX: 100, clientY: 450, bubbles: true }))
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 100, clientY: 520 }))

    expect(findPanel().style.transform).toBe('translateY(70px)')

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 100, clientY: 650 }))
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: 100, clientY: 650 }))

    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('slides the panel back after a short slow swipe', () => {
    vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValue(1000)
    const { onDismiss, findPanel, findText } = mountSwipeablePanel()

    swipe(findText(), [
      { x: 100, y: 450 },
      { x: 100, y: 470 },
    ])

    expect(onDismiss).not.toHaveBeenCalled()
    expect(findPanel().style.transform).toBe('')
  })

  it('leaves sideways moves and text fields alone', () => {
    const { onDismiss, findPanel, findText } = mountSwipeablePanel()

    swipe(findText(), [
      { x: 100, y: 450 },
      { x: 180, y: 460 },
      { x: 180, y: 640 },
    ])
    swipe(document.querySelector('#panel-input')!, [
      { x: 100, y: 450 },
      { x: 100, y: 700 },
    ])

    expect(findPanel().style.transform).toBe('')
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('lets a pointer select text instead of moving the panel', () => {
    const { onDismiss, findPanel, findText } = mountSwipeablePanel()

    vi.spyOn(window, 'getSelection').mockReturnValue({ toString: () => 'Filt' } as Selection)
    swipe(findText(), [
      { x: 100, y: 450 },
      { x: 100, y: 700 },
    ])

    expect(findPanel().style.transform).toBe('')
    expect(onDismiss).not.toHaveBeenCalled()
  })
})
