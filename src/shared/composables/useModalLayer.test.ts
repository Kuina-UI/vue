import { afterEach, describe, expect, it } from 'vitest'
import { type App, createApp, defineComponent, nextTick, ref, shallowRef } from 'vue'
import { interactiveAboveModalsAttribute, useModalLayer } from './useModalLayer'

const mountedApps: App[] = []

function mountModalLayer(panelMarkup: string) {
  const isOpen = ref(false)
  const layerElement = shallowRef<HTMLElement | null>(null)
  const panelElement = shallowRef<HTMLElement | null>(null)
  const appRoot = document.createElement('div')
  document.body.prepend(appRoot)

  const app = createApp(
    defineComponent({
      setup() {
        useModalLayer({ isOpen, layerElement, panelElement })

        return () => null
      },
    }),
  )
  app.mount(appRoot)
  mountedApps.push(app)

  async function openLayer() {
    const openedLayer = document.createElement('div')
    const openedPanel = document.createElement('div')

    openedPanel.tabIndex = -1
    openedPanel.innerHTML = panelMarkup
    openedLayer.append(openedPanel)
    document.body.append(openedLayer)
    layerElement.value = openedLayer
    panelElement.value = openedPanel
    isOpen.value = true
    await nextTick()
    return openedLayer
  }

  async function closeLayer() {
    isOpen.value = false
    await nextTick()
    layerElement.value?.remove()
    layerElement.value = null
    panelElement.value = null
  }

  return { openLayer, closeLayer }
}

function createPage() {
  const pageElement = document.createElement('main')
  const pageButton = document.createElement('button')

  pageButton.textContent = 'Open'
  pageElement.append(pageButton)
  document.body.append(pageElement)
  pageButton.focus()
  return { pageElement, pageButton }
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
  document.documentElement.style.overflow = ''
})

describe('useModalLayer', () => {
  it('puts the layer last, makes the page inert, focuses the panel and gives everything back on close', async () => {
    const { pageElement, pageButton } = createPage()
    const { openLayer, closeLayer } = mountModalLayer('<button>Cancel</button><input autofocus>')
    const openedLayer = await openLayer()

    expect(document.body.lastElementChild).toBe(openedLayer)
    expect(pageElement.hasAttribute('inert')).toBe(true)
    expect(document.activeElement).toBe(openedLayer.querySelector('input'))
    expect(document.documentElement.style.overflow).toBe('hidden')

    await closeLayer()

    expect(pageElement.hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(pageButton)
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('stacks layers, and leaves alone what was inert before', async () => {
    const { pageElement } = createPage()
    const alreadyInertElement = document.createElement('aside')

    alreadyInertElement.setAttribute('inert', '')
    document.body.prepend(alreadyInertElement)

    const firstModal = mountModalLayer('<button>First</button>')
    const secondModal = mountModalLayer('<button>Second</button>')
    const firstLayer = await firstModal.openLayer()

    await secondModal.openLayer()

    expect(firstLayer.hasAttribute('inert')).toBe(true)
    expect(document.activeElement?.textContent).toBe('Second')

    await secondModal.closeLayer()

    expect(firstLayer.hasAttribute('inert')).toBe(false)
    expect(pageElement.hasAttribute('inert')).toBe(true)
    expect(document.activeElement?.textContent).toBe('First')

    await firstModal.closeLayer()

    expect(pageElement.hasAttribute('inert')).toBe(false)
    expect(alreadyInertElement.hasAttribute('inert')).toBe(true)
  })

  it('leaves what must stay usable above modals, like the toasts, out of the inert page', async () => {
    const { pageElement } = createPage()
    const toastRegion = document.createElement('section')

    toastRegion.setAttribute(interactiveAboveModalsAttribute, '')
    document.body.append(toastRegion)

    await mountModalLayer('<button>Cancel</button>').openLayer()

    expect(pageElement.hasAttribute('inert')).toBe(true)
    expect(toastRegion.hasAttribute('inert')).toBe(false)
  })
})
