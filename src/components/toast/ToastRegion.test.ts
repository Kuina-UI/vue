import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type App, createApp, h, nextTick } from 'vue'
import { KToastRegion, type ToasterOptions } from '.'
import { useToast } from './useToast'

const toast = useToast()
const mountedApps: App[] = []

function mountToastRegion(toasterOptions: ToasterOptions = {}) {
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({ render: () => h(KToastRegion, toasterOptions) })
  app.mount(appRoot)
  mountedApps.push(app)
}

function findToastRegion() {
  return document.querySelector<HTMLElement>('section[aria-label]')
}

function findToastElements() {
  return [...document.querySelectorAll<HTMLElement>('li[data-toast-key]')]
}

function findToastElement(toastTitle: string) {
  return findToastElements().find((toastElement) => toastElement.textContent?.includes(toastTitle))
}

function findButton(buttonLabel: string) {
  return [...document.querySelectorAll<HTMLButtonElement>('button')].find(
    (buttonElement) =>
      buttonElement.textContent?.trim() === buttonLabel || buttonElement.getAttribute('aria-label') === buttonLabel,
  )
}

async function waitFor(milliseconds: number) {
  await vi.advanceTimersByTimeAsync(milliseconds)
  await nextTick()
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
})

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  toast.dismiss()
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('KToastRegion', () => {
  it('shows the newest toast first, in a region named with its shortcut', async () => {
    mountToastRegion()
    toast('Budget saved')
    toast.success('Payment sent')
    await nextTick()

    expect(findToastRegion()?.getAttribute('aria-label')).toBe('Notifications')
    expect(findToastRegion()?.getAttribute('aria-keyshortcuts')).toBe('F6')
    expect(findToastElements().map((toastElement) => toastElement.textContent?.trim())).toEqual([
      'Payment sent',
      'Budget saved',
    ])
  })

  it('closes a toast after its duration, and removes it once it faded out', async () => {
    mountToastRegion({ duration: 3000 })
    toast('Budget saved')
    await nextTick()

    await waitFor(2900)
    expect(findToastElement('Budget saved')?.hasAttribute('data-leaving')).toBe(false)

    await waitFor(100)
    expect(findToastElement('Budget saved')?.hasAttribute('data-leaving')).toBe(true)

    await waitFor(600)
    expect(findToastRegion()).toBeNull()
  })

  it('waits while the pointer is over the toasts, then counts the time left', async () => {
    mountToastRegion({ duration: 3000 })
    toast('Budget saved')
    await nextTick()
    await waitFor(1000)

    findToastRegion()!.dispatchEvent(new PointerEvent('pointerenter'))
    await waitFor(5000)
    expect(findToastElement('Budget saved')?.hasAttribute('data-leaving')).toBe(false)

    findToastRegion()!.dispatchEvent(new PointerEvent('pointerleave'))
    await waitFor(2100)
    expect(findToastElement('Budget saved')?.hasAttribute('data-leaving')).toBe(true)
  })

  it('keeps a loading toast until it is updated, then closes it after the duration', async () => {
    mountToastRegion({ duration: 3000 })
    const syncToastId = toast.loading('Syncing accounts…')
    await nextTick()
    await waitFor(10000)

    expect(findToastElement('Syncing accounts…')?.hasAttribute('data-leaving')).toBe(false)

    toast.update(syncToastId, { title: 'Accounts synced', color: 'success', loading: false })
    await waitFor(3000)

    expect(findToastElement('Accounts synced')?.hasAttribute('data-leaving')).toBe(true)
  })

  it('shows a few toasts at a time, and the next one when one leaves', async () => {
    mountToastRegion({ maxVisible: 2 })
    toast('Budget saved')
    toast('Receipt scanned')
    const sentToastId = toast('Payment sent')
    await nextTick()

    expect(findToastElements()).toHaveLength(2)
    expect(findToastElement('Budget saved')).toBeUndefined()

    toast.dismiss(sentToastId)
    await nextTick()

    expect(findToastElement('Budget saved')).toBeDefined()
  })

  it('closes with the close button, an action or Escape, and tells why', async () => {
    mountToastRegion()
    const handleDismiss = vi.fn()
    const undoDeletion = vi.fn()

    toast('Transaction deleted', { actions: [{ label: 'Undo', onClick: undoDeletion }], onDismiss: handleDismiss })
    toast('Budget saved', { onDismiss: handleDismiss })
    toast('Payment sent', { onDismiss: handleDismiss })
    await nextTick()

    findToastElement('Payment sent')!.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!.click()
    findButton('Undo')!.click()
    findToastElement('Budget saved')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()

    expect(undoDeletion).toHaveBeenCalledOnce()
    expect(handleDismiss.mock.calls).toEqual([['close'], ['action'], ['escape']])
  })

  it('keeps an action loading while its promise runs, then closes the toast', async () => {
    mountToastRegion()
    let finishRetry = () => {}

    toast.danger('Payment failed', {
      actions: [{ label: 'Try again', onClick: () => new Promise<void>((resolve) => (finishRetry = resolve)) }],
    })
    await nextTick()

    findButton('Try again')!.click()
    await nextTick()

    expect(findButton('Try again')?.getAttribute('aria-busy')).toBe('true')
    expect(findToastElement('Payment failed')?.hasAttribute('data-leaving')).toBe(false)

    finishRetry()
    await waitFor(0)

    expect(findToastElement('Payment failed')?.hasAttribute('data-leaving')).toBe(true)
  })

  it('keeps the toast open after an action that should not close it', async () => {
    mountToastRegion()
    toast('Statement ready', { actions: [{ label: 'Preview', dismiss: false }] })
    await nextTick()

    findButton('Preview')!.click()
    await nextTick()

    expect(findToastElement('Statement ready')?.hasAttribute('data-leaving')).toBe(false)
  })

  it('cannot be closed by the user when it is not dismissible', async () => {
    mountToastRegion()
    toast('You are offline', { dismissible: false, duration: Number.POSITIVE_INFINITY })
    await nextTick()

    findToastElement('You are offline')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()

    expect(findButton('Close')).toBeUndefined()
    expect(findToastElement('You are offline')?.hasAttribute('data-leaving')).toBe(false)
  })

  it('moves the focus to the newest toast with F6, and back with F6 again', async () => {
    mountToastRegion()
    const pageButton = document.createElement('button')
    document.body.append(pageButton)
    pageButton.focus()

    toast('Budget saved')
    toast('Payment sent')
    await nextTick()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'F6', bubbles: true }))
    expect(document.activeElement).toBe(findToastElement('Payment sent'))

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'F6', bubbles: true }))
    expect(document.activeElement).toBe(pageButton)
  })

  it('moves the focus to the next toast when the focused one closes', async () => {
    mountToastRegion()
    toast('Budget saved')
    toast('Payment sent')
    await nextTick()

    findToastElement('Payment sent')!.focus()
    findToastElement('Payment sent')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await waitFor(0)

    expect(document.activeElement).toBe(findToastElement('Budget saved'))
  })

  it('shows a countdown on the chosen edge, paused with the timer', async () => {
    mountToastRegion({ duration: 4000, countdown: true })
    toast('Budget saved')
    toast('Exchange rates updated', { countdown: 'top' })
    toast.loading('Syncing accounts…')
    await nextTick()

    const savedCountdown = findToastElement('Budget saved')!.querySelector<HTMLElement>('.toast-countdown')!
    const ratesCountdown = findToastElement('Exchange rates updated')!.querySelector<HTMLElement>('.toast-countdown')!

    expect(savedCountdown.classList).toContain('bottom-0')
    expect(ratesCountdown.classList).toContain('top-0')
    expect(savedCountdown.style.getPropertyValue('--toast-duration')).toBe('4000ms')
    expect(findToastElement('Syncing accounts…')!.querySelector('.toast-countdown')).toBeNull()

    findToastRegion()!.dispatchEvent(new PointerEvent('pointerenter'))
    await nextTick()

    expect(savedCountdown.classList).toContain('[animation-play-state:paused]')
  })

  it('spreads the stack while the pointer is over it', async () => {
    mountToastRegion()
    toast('Budget saved')
    toast('Payment sent')
    await nextTick()

    expect(findToastElement('Budget saved')?.className).toContain('scale-[calc(1_-_var(--toast-index)*0.05)]')

    findToastRegion()!.dispatchEvent(new PointerEvent('pointerenter'))
    await nextTick()

    expect(findToastElement('Budget saved')?.className).toContain('-translate-y-(--toast-offset)')
  })

  it('stays usable above a modal', async () => {
    mountToastRegion()
    toast('Budget saved')
    await nextTick()

    expect(findToastRegion()?.hasAttribute('data-interactive-above-modals')).toBe(true)
  })
})
