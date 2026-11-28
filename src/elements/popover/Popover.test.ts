import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref, type App } from 'vue'
import { KPopover, type PopoverContentSlotProps, type PopoverProps } from '.'

const mountedApps: App[] = []

function mountPopover(popoverProps: Partial<PopoverProps> = {}) {
  const isOpen = ref(false)
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({
    render: () =>
      h(
        KPopover,
        {
          'label': 'Add note',
          ...popoverProps,
          'open': isOpen.value,
          'onUpdate:open': (nextOpenState: boolean) => {
            isOpen.value = nextOpenState
          },
        },
        {
          default: () => [h('button', { type: 'button' }, 'Add note')],
          content: ({ close, shake }: PopoverContentSlotProps) => [
            h('textarea', { 'aria-label': 'Note' }),
            h('button', { type: 'button', onClick: shake }, 'Save'),
            h('button', { type: 'button', onClick: close }, 'Cancel'),
          ],
        },
      ),
  })
  app.mount(appRoot)
  mountedApps.push(app)

  return {
    isOpen,
    findTrigger: () => appRoot.querySelector('button') as HTMLButtonElement,
    findPanel: () => document.querySelector<HTMLElement>('[role="dialog"]'),
    findPanelButton: (buttonLabel: string) =>
      [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
        (panelButton) => panelButton.textContent === buttonLabel,
      ),
  }
}

async function flushVueUpdates() {
  for (let tickIndex = 0; tickIndex < 5; tickIndex++) await nextTick()
}

async function pressEscape() {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
  await flushVueUpdates()
}

async function pressPointerOn(pressedElement: Element) {
  pressedElement.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
  await flushVueUpdates()
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('KPopover', () => {
  it('opens on a click, describes the link from the trigger and moves the focus into the panel', async () => {
    const { isOpen, findTrigger, findPanel } = mountPopover()

    expect(findTrigger().getAttribute('aria-haspopup')).toBe('dialog')
    expect(findTrigger().getAttribute('aria-expanded')).toBe('false')

    findTrigger().click()
    await flushVueUpdates()

    expect(isOpen.value).toBe(true)
    expect(findTrigger().getAttribute('aria-expanded')).toBe('true')
    expect(findTrigger().getAttribute('aria-controls')).toBe(findPanel()?.id)
    expect(findPanel()?.getAttribute('aria-label')).toBe('Add note')
    expect(document.activeElement).toBe(findPanel())

    findTrigger().click()
    await flushVueUpdates()

    expect(isOpen.value).toBe(false)
    expect(findPanel()).toBeNull()
  })

  it('closes on Escape and gives the focus back to the trigger', async () => {
    const { isOpen, findTrigger } = mountPopover()

    findTrigger().click()
    await flushVueUpdates()
    await pressEscape()

    expect(isOpen.value).toBe(false)
    expect(document.activeElement).toBe(findTrigger())
  })

  it('closes on a press outside but stays open for a layer opened above it', async () => {
    const { isOpen, findTrigger } = mountPopover()

    findTrigger().click()
    await flushVueUpdates()

    const layerOpenedAbove = document.createElement('div')
    document.body.append(layerOpenedAbove)
    await pressPointerOn(layerOpenedAbove)

    expect(isOpen.value).toBe(true)

    const pageContent = document.createElement('div')
    document.body.prepend(pageContent)
    await pressPointerOn(pageContent)

    expect(isOpen.value).toBe(false)
    expect(document.activeElement).not.toBe(findTrigger())
  })

  it('closes only the topmost popover on Escape', async () => {
    const outerPopover = mountPopover({ label: 'Filters' })
    outerPopover.findTrigger().click()
    await flushVueUpdates()

    const innerPopover = mountPopover({ label: 'Date range' })
    innerPopover.findTrigger().click()
    await flushVueUpdates()

    await pressEscape()

    expect(innerPopover.isOpen.value).toBe(false)
    expect(outerPopover.isOpen.value).toBe(true)
  })

  it('opens on hover after the delay, keeps the focus on the page and ignores a quick click', async () => {
    const { isOpen, findTrigger, findPanel } = mountPopover({ showOnHover: true })

    findTrigger().dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }))
    vi.advanceTimersByTime(100)
    await flushVueUpdates()

    expect(isOpen.value).toBe(false)

    vi.advanceTimersByTime(50)
    await flushVueUpdates()

    expect(isOpen.value).toBe(true)
    expect(document.activeElement).not.toBe(findPanel())

    findTrigger().click()
    await flushVueUpdates()

    expect(isOpen.value).toBe(true)
  })

  it('lets the content close or shake the popover', async () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frameCallback) => {
      frameCallback(0)
      return 0
    })
    const { isOpen, findTrigger, findPanel, findPanelButton } = mountPopover()

    findTrigger().click()
    await flushVueUpdates()
    findPanelButton('Save')?.click()
    await flushVueUpdates()

    expect(findPanel()?.className).toContain('shake')

    findPanelButton('Cancel')?.click()
    await flushVueUpdates()

    expect(isOpen.value).toBe(false)
    expect(document.activeElement).toBe(findTrigger())
  })
})

describe('KPopover anchor', () => {
  function mountAnchoredPopover(popoverProps: Partial<PopoverProps>) {
    const isOpen = ref(false)
    const appRoot = document.createElement('div')
    document.body.append(appRoot)

    const app = createApp({
      render: () =>
        h(
          KPopover,
          {
            'label': 'Transaction',
            ...popoverProps,
            'open': isOpen.value,
            'onUpdate:open': (nextOpenState: boolean) => {
              isOpen.value = nextOpenState
            },
          },
          { content: () => [h('p', 'Corner Coffee')] },
        ),
    })
    app.mount(appRoot)
    mountedApps.push(app)

    return { isOpen, findPanel: () => document.querySelector<HTMLElement>('[role="dialog"]') }
  }

  it('opens at a point, like a right click, and gives the focus back to what had it', async () => {
    const focusedBeforeOpen = document.createElement('button')
    document.body.append(focusedBeforeOpen)
    focusedBeforeOpen.focus()
    const { isOpen, findPanel } = mountAnchoredPopover({ anchor: { x: 120, y: 80 }, align: 'start' })

    isOpen.value = true
    await flushVueUpdates()

    expect(findPanel()?.style.left).toBe('120px')
    expect(findPanel()?.style.top).toBe('80px')
    expect(document.activeElement).toBe(findPanel())

    await pressEscape()

    expect(isOpen.value).toBe(false)
    expect(document.activeElement).toBe(focusedBeforeOpen)
  })

  it('opens on hover over an anchor element, like a table row', async () => {
    const transactionRow = document.createElement('div')
    document.body.append(transactionRow)
    const { isOpen } = mountAnchoredPopover({ anchor: transactionRow, showOnHover: true })
    await flushVueUpdates()

    transactionRow.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }))
    vi.advanceTimersByTime(150)
    await flushVueUpdates()

    expect(isOpen.value).toBe(true)
  })
})
