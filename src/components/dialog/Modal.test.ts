import { afterEach, describe, expect, it, vi } from 'vitest'
import { type App, createApp, h, nextTick, ref, type Slots } from 'vue'
import { KButton } from '../../elements/button'
import { KSelect } from '../select'
import { KTextField } from '../text-field'
import { KModal } from '.'

const mountedApps: App[] = []

function mountModal(modalProps: Record<string, unknown> = {}, modalSlots: Partial<Slots> = {}) {
  const isOpen = ref(false)
  const modalEvents = { closePrevented: vi.fn(), afterClose: vi.fn() }
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({
    render: () =>
      h(
        KModal,
        {
          'title': 'Edit transaction',
          'description': 'Change how this transaction appears in your reports.',
          ...modalProps,
          'open': isOpen.value,
          'onUpdate:open': (isNowOpen: boolean) => {
            isOpen.value = isNowOpen
          },
          'onClosePrevented': modalEvents.closePrevented,
          'onAfterClose': modalEvents.afterClose,
        },
        {
          default: () => [h(KButton, { label: 'Edit' })],
          ...modalSlots,
        },
      ),
  })
  app.mount(appRoot)
  mountedApps.push(app)

  return {
    isOpen,
    modalEvents,
    appRoot,
    findTrigger: () => appRoot.querySelector<HTMLButtonElement>('button')!,
    findPanel: () => [...document.querySelectorAll<HTMLElement>('[aria-modal="true"]')].at(-1) ?? null,
    findOverlay: () =>
      document.querySelector<HTMLElement>('[aria-modal="true"]')?.previousElementSibling as HTMLElement,
  }
}

async function flushVueUpdates() {
  for (let tickIndex = 0; tickIndex < 5; tickIndex++) await nextTick()
}

function pressKey(keyName: string, pressedElement: Element | null = document.activeElement) {
  pressedElement?.dispatchEvent(new KeyboardEvent('keydown', { key: keyName, bubbles: true, cancelable: true }))
}

async function openFromTrigger(triggerElement: HTMLButtonElement) {
  triggerElement.focus()
  triggerElement.click()
  await flushVueUpdates()
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
  document.documentElement.style.overflow = ''
  vi.restoreAllMocks()
})

describe('KModal', () => {
  it('opens from its trigger, names itself and makes the page inert', async () => {
    const { isOpen, appRoot, findTrigger, findPanel } = mountModal(
      {},
      { body: () => [h('input', { 'aria-label': 'Merchant', 'autofocus': true })] },
    )

    expect(findTrigger().getAttribute('aria-haspopup')).toBe('dialog')
    expect(findPanel()).toBeNull()

    await openFromTrigger(findTrigger())

    const panelElement = findPanel()!
    const titleId = panelElement.getAttribute('aria-labelledby')!

    expect(isOpen.value).toBe(true)
    expect(panelElement.getAttribute('role')).toBe('dialog')
    expect(document.getElementById(titleId)?.textContent?.trim()).toBe('Edit transaction')
    expect(document.getElementById(panelElement.getAttribute('aria-describedby')!)?.textContent?.trim()).toContain(
      'Change how',
    )
    expect(findTrigger().getAttribute('aria-expanded')).toBe('true')
    expect(appRoot.hasAttribute('inert')).toBe(true)
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Merchant')
  })

  it('closes with Escape, the close button and the overlay, and gives the focus back', async () => {
    const { isOpen, findTrigger, findPanel, findOverlay } = mountModal()

    await openFromTrigger(findTrigger())
    pressKey('Escape', findPanel())
    await flushVueUpdates()

    expect(isOpen.value).toBe(false)
    expect(document.activeElement).toBe(findTrigger())

    await openFromTrigger(findTrigger())
    findPanel()!.querySelector<HTMLButtonElement>('button[aria-label="Close"], button')!.click()
    await flushVueUpdates()

    expect(isOpen.value).toBe(false)

    await openFromTrigger(findTrigger())

    const overlayPress = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 })

    findOverlay().dispatchEvent(overlayPress)
    await flushVueUpdates()

    expect(isOpen.value).toBe(false)
    expect(overlayPress.defaultPrevented).toBe(true)
  })

  it('stays open when it cannot be dismissed, and tells why with a shake', async () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frameCallback) => {
      frameCallback(0)
      return 0
    })
    const { isOpen, modalEvents, findTrigger, findPanel, findOverlay } = mountModal({ dismissible: false })

    await openFromTrigger(findTrigger())
    pressKey('Escape', findPanel())
    findOverlay().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    await flushVueUpdates()

    expect(isOpen.value).toBe(true)
    expect(modalEvents.closePrevented).toHaveBeenCalledTimes(2)
    expect(findPanel()?.className).toContain('shake')
  })

  it('gives close to its slots, and lets a content slot replace everything', async () => {
    const { isOpen, findTrigger, findPanel } = mountModal(
      {},
      {
        footer: ({ close }: { close: () => void }) => [h('button', { onClick: close }, 'Cancel')],
      },
    )

    await openFromTrigger(findTrigger())
    ;[...findPanel()!.querySelectorAll('button')].find((panelButton) => panelButton.textContent === 'Cancel')!.click()
    await flushVueUpdates()

    expect(isOpen.value).toBe(false)

    const replacedModal = mountModal({}, { content: () => [h('p', 'Only this')] })

    await openFromTrigger(replacedModal.findTrigger())

    expect(replacedModal.findPanel()?.textContent).toBe('Only this')
    expect(replacedModal.findPanel()?.hasAttribute('aria-labelledby')).toBe(false)
  })

  it('takes its look from its props', async () => {
    const { findTrigger, findPanel } = mountModal(
      { size: 'sm', translucent: true, alert: true, dividers: true },
      { body: () => [h('p', 'Body')] },
    )

    await openFromTrigger(findTrigger())

    expect(findPanel()?.getAttribute('role')).toBe('alertdialog')
    expect(findPanel()?.className).toContain('max-w-105')
    expect(findPanel()?.className).toContain('backdrop-blur-[16px]')
    expect(findPanel()?.firstElementChild?.className).toContain('border-b')

    const fullscreenModal = mountModal({ fullscreen: true })

    await openFromTrigger(fullscreenModal.findTrigger())

    expect(document.querySelectorAll('[aria-modal="true"]')[1]?.className).toContain('inset-0')
  })

  it('puts the fields it holds on its widget surface', async () => {
    const { findTrigger, findPanel } = mountModal({}, { body: () => [h(KTextField, { label: 'Merchant' })] })

    await openFromTrigger(findTrigger())

    expect(findPanel()?.querySelector('label')?.className).toContain('from-widget')
  })

  it('lets Escape close an open select inside it before the modal', async () => {
    const { isOpen, findTrigger, findPanel } = mountModal(
      {},
      {
        body: () => [
          h(KSelect, {
            label: 'Category',
            options: [
              { value: 'food', label: 'Food' },
              { value: 'travel', label: 'Travel' },
            ],
          }),
        ],
      },
    )

    await openFromTrigger(findTrigger())

    const selectTrigger = findPanel()!.querySelector<HTMLElement>('[role="combobox"]')!

    selectTrigger.focus()
    selectTrigger.click()
    await flushVueUpdates()

    expect(document.querySelector('[role="listbox"]')).not.toBeNull()

    pressKey('Escape', selectTrigger)
    await flushVueUpdates()

    expect(document.querySelector('[role="listbox"]')).toBeNull()
    expect(isOpen.value).toBe(true)
  })

  it('keeps the page still until its closing animation ends, then tells it has closed', async () => {
    const { modalEvents, findTrigger, findPanel } = mountModal()

    await openFromTrigger(findTrigger())
    pressKey('Escape', findPanel())
    await flushVueUpdates()

    expect(document.documentElement.style.overflow).toBe('hidden')
    expect(modalEvents.afterClose).not.toHaveBeenCalled()

    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(document.documentElement.style.overflow).toBe('')
    expect(modalEvents.afterClose).toHaveBeenCalledOnce()
  })
})
