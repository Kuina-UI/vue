import { afterEach, describe, expect, it, vi } from 'vitest'
import { type App, createApp, h, nextTick, ref, type Slots } from 'vue'
import { KButton } from '../../elements/button'
import { KTextField } from '../text-field'
import { KDrawer } from '.'

const mountedApps: App[] = []

function mountDrawer(drawerProps: Record<string, unknown> = {}, drawerSlots: Partial<Slots> = {}) {
  const isOpen = ref(false)
  const drawerEvents = { closePrevented: vi.fn() }
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({
    render: () =>
      h(
        KDrawer,
        {
          'title': 'Acme Corp',
          'description': 'Payment received on Nov 21, 2026.',
          ...drawerProps,
          'open': isOpen.value,
          'onUpdate:open': (isNowOpen: boolean) => {
            isOpen.value = isNowOpen
          },
          'onClosePrevented': drawerEvents.closePrevented,
        },
        {
          default: () => [h(KButton, { label: 'Details' })],
          body: () => [h('p', { id: 'drawer-text' }, 'Receipt')],
          ...drawerSlots,
        },
      ),
  })
  app.mount(appRoot)
  mountedApps.push(app)

  return {
    isOpen,
    drawerEvents,
    appRoot,
    findTrigger: () => appRoot.querySelector<HTMLButtonElement>('button')!,
    findPanel: () => [...document.querySelectorAll<HTMLElement>('[aria-modal="true"]')].at(-1) ?? null,
    findHandles: () =>
      [...(document.querySelector('[aria-modal="true"]')?.children ?? [])].filter(
        (panelChild) => panelChild.getAttribute('aria-hidden') === 'true',
      ),
  }
}

async function flushVueUpdates() {
  for (let tickIndex = 0; tickIndex < 5; tickIndex++) await nextTick()
}

async function openFromTrigger(triggerElement: HTMLButtonElement) {
  triggerElement.focus()
  triggerElement.click()
  await flushVueUpdates()
}

function swipeAcross(pressedElement: Element, startX: number, endX: number) {
  pressedElement.dispatchEvent(new PointerEvent('pointerdown', { clientX: startX, clientY: 300, bubbles: true }))
  window.dispatchEvent(new PointerEvent('pointermove', { clientX: (startX + endX) / 2, clientY: 300 }))
  window.dispatchEvent(new PointerEvent('pointermove', { clientX: endX, clientY: 300 }))
  window.dispatchEvent(new PointerEvent('pointerup', { clientX: endX, clientY: 300 }))
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
  document.documentElement.style.overflow = ''
  vi.restoreAllMocks()
})

describe('KDrawer', () => {
  it('opens from its trigger at the end of the page, named, with the page inert', async () => {
    const { isOpen, appRoot, findTrigger, findPanel, findHandles } = mountDrawer()

    await openFromTrigger(findTrigger())

    const panelElement = findPanel()!

    expect(isOpen.value).toBe(true)
    expect(panelElement.getAttribute('role')).toBe('dialog')
    expect(document.getElementById(panelElement.getAttribute('aria-labelledby')!)?.textContent?.trim()).toBe(
      'Acme Corp',
    )
    expect(panelElement.className).toContain('end-0')
    expect(panelElement.className).toContain('max-w-md')
    expect(appRoot.hasAttribute('inert')).toBe(true)
    expect(findHandles()).toHaveLength(0)
  })

  it('shows a handle above its content at the bottom, and below it at the top', async () => {
    const bottomDrawer = mountDrawer({ side: 'bottom', size: 'lg' })

    await openFromTrigger(bottomDrawer.findTrigger())

    expect(bottomDrawer.findPanel()?.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
    expect(bottomDrawer.findPanel()?.className).toContain('rounded-t-2xl')
    expect(bottomDrawer.findPanel()?.className).not.toContain('max-w-xl')
    expect(bottomDrawer.findPanel()?.querySelector('button[aria-label="Close"]')?.className).toContain('top-9')

    mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
    document.body.replaceChildren()

    const topDrawer = mountDrawer({ side: 'top' })

    await openFromTrigger(topDrawer.findTrigger())

    expect(topDrawer.findPanel()?.lastElementChild?.getAttribute('aria-hidden')).toBe('true')
    expect(topDrawer.findPanel()?.querySelector('button[aria-label="Close"]')?.className).toContain('top-4')
  })

  it('lets its handle be forced on or off', async () => {
    const sideDrawer = mountDrawer({ handle: true })

    await openFromTrigger(sideDrawer.findTrigger())

    expect(sideDrawer.findHandles()).toHaveLength(1)

    mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
    document.body.replaceChildren()

    const bottomDrawer = mountDrawer({ side: 'bottom', handle: false })

    await openFromTrigger(bottomDrawer.findTrigger())

    expect(bottomDrawer.findHandles()).toHaveLength(0)
  })

  it('floats away from the edges when inset', async () => {
    const { findTrigger, findPanel } = mountDrawer({ side: 'start', size: 'sm', inset: true })

    await openFromTrigger(findTrigger())

    expect(findPanel()?.className).toContain('start-2')
    expect(findPanel()?.className).toContain('rounded-2xl')
    expect(findPanel()?.className).toContain('max-w-sm')
  })

  it('closes with Escape and the overlay, and gives the focus back', async () => {
    const { isOpen, findTrigger, findPanel } = mountDrawer()

    await openFromTrigger(findTrigger())
    findPanel()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await flushVueUpdates()

    expect(isOpen.value).toBe(false)
    expect(document.activeElement).toBe(findTrigger())

    await openFromTrigger(findTrigger())
    findPanel()!.previousElementSibling!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    await flushVueUpdates()

    expect(isOpen.value).toBe(false)
  })

  it('closes when swiped toward its edge, unless swiping is turned off', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(900, 0, 380, 800))
    const swipeableDrawer = mountDrawer()

    await openFromTrigger(swipeableDrawer.findTrigger())
    swipeAcross(document.getElementById('drawer-text')!, 1000, 1250)
    await flushVueUpdates()

    expect(swipeableDrawer.isOpen.value).toBe(false)

    await new Promise((resolve) => setTimeout(resolve, 0))
    mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
    document.body.replaceChildren()

    const fixedDrawer = mountDrawer({ swipeToClose: false })

    await openFromTrigger(fixedDrawer.findTrigger())
    swipeAcross(document.getElementById('drawer-text')!, 1000, 1250)
    await flushVueUpdates()

    expect(fixedDrawer.isOpen.value).toBe(true)
    expect(fixedDrawer.findPanel()?.style.transform).toBe('')
  })

  it('stays open when it cannot be dismissed, even when swiped', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(900, 0, 380, 800))
    const { isOpen, drawerEvents, findTrigger, findPanel } = mountDrawer({ dismissible: false })

    await openFromTrigger(findTrigger())
    swipeAcross(document.getElementById('drawer-text')!, 1000, 1250)
    findPanel()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await flushVueUpdates()

    expect(isOpen.value).toBe(true)
    expect(findPanel()?.style.transform).toBe('')
    expect(drawerEvents.closePrevented).toHaveBeenCalledOnce()
  })

  it('leaves closing swipes on its body to itself, until the body is scrolled', async () => {
    const sideDrawer = mountDrawer()

    await openFromTrigger(sideDrawer.findTrigger())

    expect(document.getElementById('drawer-text')?.parentElement?.className).toContain('touch-pan-y')

    mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
    document.body.replaceChildren()

    const bottomDrawer = mountDrawer({ side: 'bottom' })

    await openFromTrigger(bottomDrawer.findTrigger())

    const drawerBody = document.getElementById('drawer-text')!.parentElement!

    expect(drawerBody.className).toContain('touch-pan-down')
    expect(drawerBody.hasAttribute('data-scrolled')).toBe(false)

    drawerBody.scrollTop = 120
    drawerBody.dispatchEvent(new Event('scroll'))
    await flushVueUpdates()

    expect(drawerBody.hasAttribute('data-scrolled')).toBe(true)
  })

  it('puts the fields it holds on its widget surface', async () => {
    const { findTrigger, findPanel } = mountDrawer({}, { body: () => [h(KTextField, { label: 'Merchant' })] })

    await openFromTrigger(findTrigger())

    expect(findPanel()?.querySelector('label')?.className).toContain('from-widget')
  })
})
