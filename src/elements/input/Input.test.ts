import { Search } from 'lucide-vue-next'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick, ref, type App } from 'vue'
import { KInput } from '.'

const mountedApps: App[] = []

function mountInput(inputProps: Record<string, unknown> = {}) {
  const fieldValue = ref(inputProps.modelValue as string | undefined)
  const unmaskedFieldValue = ref(inputProps.unmasked as string | undefined)
  const clearCount = ref(0)
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({
    render: () =>
      h(KInput, {
        'aria-label': 'Search transactions',
        ...inputProps,
        'modelValue': fieldValue.value,
        'onUpdate:modelValue': (nextValue: string | undefined) => {
          fieldValue.value = nextValue
        },
        'unmasked': unmaskedFieldValue.value,
        'onUpdate:unmasked': (nextValue: string | undefined) => {
          unmaskedFieldValue.value = nextValue
        },
        'onClear': () => {
          clearCount.value++
        },
      }),
  })
  app.mount(appRoot)
  mountedApps.push(app)

  return {
    fieldValue,
    unmaskedFieldValue,
    clearCount,
    findRoot: () => appRoot.firstElementChild as HTMLElement,
    findInput: () => appRoot.querySelector('input') as HTMLInputElement,
    findClearButton: () => appRoot.querySelector('button'),
  }
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
})

describe('KInput', () => {
  it('pads the input itself when nothing sits beside it', () => {
    const { findRoot, findInput } = mountInput()

    expect(findInput().className).toContain('ps-4')
    expect(findInput().className).toContain('pe-4')
    expect(findRoot().className).not.toContain('ps-4')
  })

  it('moves the leading gutter to the container when an icon leads', () => {
    const { findRoot, findInput } = mountInput({ leadingIcon: Search, pill: false })

    expect(findRoot().className).toContain('ps-3')
    expect(findRoot().className).toContain('rounded-lg')
    expect(findInput().className).not.toContain('ps-3')
    expect(findInput().className).toContain('pe-3')
  })

  it('passes native attributes to the input and keeps password managers away from anonymous fields', () => {
    const anonymousInput = mountInput({ inputmode: 'numeric' }).findInput()

    expect(anonymousInput.getAttribute('aria-label')).toBe('Search transactions')
    expect(anonymousInput.getAttribute('inputmode')).toBe('numeric')
    expect(anonymousInput.getAttribute('data-1p-ignore')).toBe('true')
    expect(mountInput({ name: 'email', autocomplete: 'email' }).findInput().hasAttribute('data-1p-ignore')).toBe(false)
    expect(mountInput({ allowAutofillExtensions: true }).findInput().hasAttribute('data-1p-ignore')).toBe(false)
  })

  it('shows the clear button only for an editable value', async () => {
    expect(mountInput({ clearable: true }).findClearButton()).toBeNull()
    expect(mountInput({ clearable: true, modelValue: 'Coffee', disabled: true }).findClearButton()).toBeNull()
    expect(mountInput({ clearable: true, modelValue: 'Coffee', readonly: true }).findClearButton()).toBeNull()

    const { fieldValue, clearCount, findInput, findClearButton } = mountInput({ clearable: true, modelValue: 'Coffee' })

    findClearButton()?.click()
    await nextTick()

    expect(fieldValue.value).toBe('')
    expect(clearCount.value).toBe(1)
    expect(document.activeElement).toBe(findInput())
    expect(findClearButton()).toBeNull()
  })

  it('focuses the input and puts the caret at the end when its container is pressed', () => {
    const { findRoot, findInput } = mountInput({ modelValue: 'Coffee', leadingIcon: Search })

    findRoot().dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, detail: 1 }))

    expect(document.activeElement).toBe(findInput())
    expect(findInput().selectionStart).toBe(6)
    expect(findInput().selectionEnd).toBe(6)
  })

  it('masks what is typed and fills both models', async () => {
    const { fieldValue, unmaskedFieldValue, findInput } = mountInput({ mask: '##:##' })

    findInput().focus()
    findInput().value = '0930'
    findInput().dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }))
    await nextTick()

    expect(findInput().value).toBe('09:30')
    expect(fieldValue.value).toBe('09:30')
    expect(unmaskedFieldValue.value).toBe('0930')
  })
})
