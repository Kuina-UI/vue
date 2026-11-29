import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { type App, createApp, defineComponent, h, nextTick, watch } from 'vue'
import { useOverlay } from '../../shared/composables/useOverlay'
import { KOverlayHost } from '.'

const mountedApps: App[] = []

const NoteEditor = defineComponent({
  props: {
    open: Boolean,
    note: { type: String, required: true },
  },
  emits: {
    'update:open': (isOpen: boolean) => typeof isOpen === 'boolean',
    'close': (savedNote: string) => typeof savedNote === 'string',
    'afterClose': () => true,
  },
  setup(noteEditorProps, { emit }) {
    watch(
      () => noteEditorProps.open,
      (isOpen) => {
        if (!isOpen) setTimeout(() => emit('afterClose'), 0)
      },
    )

    return () =>
      noteEditorProps.open
        ? h('div', { role: 'dialog' }, [
            h('p', noteEditorProps.note),
            h('button', { id: 'save-note', onClick: () => emit('close', `${noteEditorProps.note} (saved)`) }, 'Save'),
            h('button', { id: 'dismiss-note', onClick: () => emit('update:open', false) }, 'Dismiss'),
          ])
        : h('div', { id: 'closing-note' })
  },
})

function mountOverlayHost() {
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({ render: () => h(KOverlayHost) })
  app.mount(appRoot)
  mountedApps.push(app)

  return appRoot
}

async function waitForAfterClose() {
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('KOverlayHost', () => {
  it('shows a component opened from code, and resolves with the value it closes with', async () => {
    const hostRoot = mountOverlayHost()
    const noteEditor = useOverlay(NoteEditor)
    const savedNote = noteEditor.open({ note: 'Lunch with Acme' })

    expectTypeOf(savedNote).toEqualTypeOf<Promise<string | undefined>>()

    await nextTick()

    expect(hostRoot.querySelector('[role="dialog"] p')?.textContent).toBe('Lunch with Acme')

    hostRoot.querySelector<HTMLButtonElement>('#save-note')!.click()

    await expect(savedNote).resolves.toBe('Lunch with Acme (saved)')
    await nextTick()

    expect(hostRoot.querySelector('#closing-note')).not.toBeNull()

    await waitForAfterClose()

    expect(hostRoot.querySelector('#closing-note')).toBeNull()
  })

  it('resolves with undefined when the component is dismissed', async () => {
    const hostRoot = mountOverlayHost()
    const savedNote = useOverlay(NoteEditor).open({ note: 'Taxi' })

    await nextTick()
    hostRoot.querySelector<HTMLButtonElement>('#dismiss-note')!.click()

    await expect(savedNote).resolves.toBeUndefined()
    await waitForAfterClose()

    expect(hostRoot.children).toHaveLength(0)
  })

  it('lets the code that opened a component close it', async () => {
    const hostRoot = mountOverlayHost()
    const noteEditor = useOverlay(NoteEditor)
    const savedNote = noteEditor.open({ note: 'Hotel' })

    await nextTick()
    noteEditor.close('Hotel (closed from code)')

    await expect(savedNote).resolves.toBe('Hotel (closed from code)')
    await waitForAfterClose()

    expect(hostRoot.children).toHaveLength(0)
  })

  it('warns when no host is there to show the component, and shows it once a host is added', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const noteEditor = useOverlay(NoteEditor)

    noteEditor.open({ note: 'Parking' })

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('<KOverlayHost />'))

    const hostRoot = mountOverlayHost()

    expect(hostRoot.querySelector('[role="dialog"] p')?.textContent).toBe('Parking')

    noteEditor.close()
    await waitForAfterClose()

    expect(hostRoot.children).toHaveLength(0)
  })
})
