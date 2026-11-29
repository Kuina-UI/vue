import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, type App } from 'vue'
import { KSeparator, type SeparatorProps } from '.'

const mountedApps: App[] = []

function mountSeparator(separatorProps: SeparatorProps = {}, separatorLabelSlot?: () => string) {
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({
    render: () => h(KSeparator, separatorProps, separatorLabelSlot && { default: separatorLabelSlot }),
  })
  app.mount(appRoot)
  mountedApps.push(app)

  return {
    findSeparator: () => appRoot.firstElementChild as HTMLElement,
  }
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
})

describe('KSeparator', () => {
  it('draws a single line announced as a separator without a label', () => {
    const separator = mountSeparator().findSeparator()

    expect(separator.getAttribute('role')).toBe('separator')
    expect(separator.children).toHaveLength(1)
  })

  it('puts the label between two lines and lets screen readers read it', () => {
    const separator = mountSeparator({ label: 'or' }).findSeparator()

    expect(separator.hasAttribute('role')).toBe(false)
    expect(separator.children).toHaveLength(3)
    expect(separator.children[1]?.textContent).toBe('or')
  })

  it('replaces the label with the default slot', () => {
    const separator = mountSeparator({}, () => 'or continue with').findSeparator()

    expect(separator.hasAttribute('role')).toBe(false)
    expect(separator.children[1]?.textContent?.trim()).toBe('or continue with')
  })

  it('lets the ui prop replace the classes of each part', () => {
    const separator = mountSeparator({ label: 'or', ui: { line: 'bg-primary', label: 'normal-case' } }).findSeparator()

    expect(separator.children[0]?.className).toContain('bg-primary')
    expect(separator.children[0]?.className).not.toContain('bg-line')
    expect(separator.children[1]?.className).toContain('normal-case')
    expect(separator.children[1]?.className).not.toContain('uppercase')
  })
})
