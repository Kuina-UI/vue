import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick, ref, type App } from 'vue'
import { KCheckbox } from '.'

const mountedApps: App[] = []

function mountCheckbox(checkboxProps: Record<string, unknown> = {}) {
  const isChecked = ref(Boolean(checkboxProps.modelValue))
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({
    render: () =>
      h(KCheckbox, {
        'label': 'Select all transactions',
        ...checkboxProps,
        'modelValue': isChecked.value,
        'onUpdate:modelValue': (nextCheckedState: boolean) => {
          isChecked.value = nextCheckedState
        },
      }),
  })
  app.mount(appRoot)
  mountedApps.push(app)

  return {
    isChecked,
    appRoot,
    findInput: () => appRoot.querySelector('input') as HTMLInputElement,
  }
}

async function flushVueUpdates() {
  for (let tickIndex = 0; tickIndex < 5; tickIndex++) await nextTick()
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
})

describe('KCheckbox', () => {
  it('marks the input as indeterminate, so screen readers announce a mixed state', async () => {
    const { findInput } = mountCheckbox({ indeterminate: true })
    await flushVueUpdates()

    expect(findInput().indeterminate).toBe(true)
  })

  it('follows the indeterminate prop again after a click', async () => {
    const { isChecked, findInput } = mountCheckbox({ indeterminate: true })
    await flushVueUpdates()

    findInput().click()
    await flushVueUpdates()

    expect(isChecked.value).toBe(true)
    expect(findInput().indeterminate).toBe(true)
  })

  it('keeps the label for screen readers only when it is hidden', () => {
    const { appRoot } = mountCheckbox({ hideLabel: true })

    expect(appRoot.querySelector('span.sr-only')?.textContent).toBe('Select all transactions')
  })
})
