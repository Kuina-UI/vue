import { afterEach, describe, expect, it, vi } from 'vitest'
import { type App, createApp, defineComponent, h, nextTick } from 'vue'
import { KOverlayHost } from '../../blocks/overlay-host'
import { useConfirm } from '.'

const mountedApps: App[] = []

function mountOverlayHost() {
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({ render: () => h(KOverlayHost) })
  app.mount(appRoot)
  mountedApps.push(app)
}

async function flushVueUpdates() {
  for (let tickIndex = 0; tickIndex < 5; tickIndex++) await nextTick()
}

async function waitForClosingAnimation() {
  await flushVueUpdates()
  await new Promise((resolve) => setTimeout(resolve, 50))
  await flushVueUpdates()
}

function findDialog() {
  return document.querySelector<HTMLElement>('[role="alertdialog"]')
}

function findDialogButton(buttonLabel: string) {
  return [...(findDialog()?.querySelectorAll('button') ?? [])].find(
    (dialogButton) => dialogButton.textContent?.trim() === buttonLabel,
  )
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
  document.documentElement.style.overflow = ''
  vi.restoreAllMocks()
})

describe('useConfirm', () => {
  it('asks in an alert dialog with the focus on Cancel, and resolves with true when confirmed', async () => {
    mountOverlayHost()
    const confirm = useConfirm()
    const isConfirmed = confirm({
      title: 'Delete transaction?',
      description: "This can't be undone.",
      confirmLabel: 'Delete transaction',
      destructive: true,
    })

    await flushVueUpdates()

    expect(document.getElementById(findDialog()!.getAttribute('aria-labelledby')!)?.textContent?.trim()).toBe(
      'Delete transaction?',
    )
    expect(document.activeElement).toBe(findDialogButton('Cancel'))
    expect(findDialogButton('Delete transaction')?.className).toContain('light:before:bg-red-600')
    expect(findDialog()!.querySelectorAll('button')).toHaveLength(2)

    findDialogButton('Delete transaction')!.click()

    await expect(isConfirmed).resolves.toBe(true)
    await waitForClosingAnimation()

    expect(findDialog()).toBeNull()
  })

  it('shows the icon before the title, without naming the dialog after it', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const ProviderLogo = defineComponent({ render: () => h('svg', { id: 'provider-logo' }) })

    mountOverlayHost()
    const isConfirmed = useConfirm()({ title: 'Disconnect provider?', icon: ProviderLogo })

    await flushVueUpdates()

    const dialogTitle = document.getElementById(findDialog()!.getAttribute('aria-labelledby')!)

    expect(dialogTitle?.querySelector('[aria-hidden="true"] #provider-logo')).not.toBeNull()
    expect(dialogTitle?.textContent?.trim()).toBe('Disconnect provider?')
    expect(warnSpy).not.toHaveBeenCalled()

    findDialogButton('Cancel')!.click()

    await expect(isConfirmed).resolves.toBe(false)
    await waitForClosingAnimation()
  })

  it('resolves with false when cancelled or dismissed', async () => {
    mountOverlayHost()
    const confirm = useConfirm()
    const cancelledConfirmation = confirm({ title: 'Archive budget?' })

    await flushVueUpdates()
    findDialogButton('Cancel')!.click()

    await expect(cancelledConfirmation).resolves.toBe(false)
    await waitForClosingAnimation()

    const dismissedConfirmation = confirm({ title: 'Archive budget?' })

    await flushVueUpdates()
    findDialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))

    await expect(dismissedConfirmation).resolves.toBe(false)
  })
})
