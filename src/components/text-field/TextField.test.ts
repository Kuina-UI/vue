import { Copy, Pencil, Search } from '@lucide/vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, ref, type App } from 'vue'
import { provideSurface } from '../../shared/composables/useSurface'
import { KTextField } from '.'

const mountedApps: App[] = []

function mountTextField(
  textFieldProps: Record<string, unknown> = {},
  textFieldSlots: Record<string, () => unknown> = {},
) {
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({
    render: () => h(KTextField, { label: 'Search transactions', ...textFieldProps }, textFieldSlots),
  })
  app.mount(appRoot)
  mountedApps.push(app)

  return {
    findInput: () => appRoot.querySelector('input'),
    findLabel: () => appRoot.querySelector('label'),
    findTrailingAction: () => appRoot.querySelector<HTMLElement>('a, button'),
  }
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('KTextField', () => {
  it('rests the label inside the empty field and keeps the placeholder hidden', () => {
    const { findInput, findLabel } = mountTextField({ placeholder: 'Merchant or amount', leadingIcon: Search })

    expect(findLabel()?.className).toContain('peer-placeholder-shown:top-1/2')
    expect(findInput()?.getAttribute('placeholder')).toBe(' ')
  })

  it('keeps the label up and shows the placeholder when the label always floats', () => {
    const { findInput, findLabel } = mountTextField({
      placeholder: 'Merchant or amount',
      leadingIcon: Search,
      floatLabel: 'always',
    })

    expect(findLabel()?.className).toContain('top-0')
    expect(findLabel()?.className).toContain('text-xs')
    expect(findLabel()?.className).not.toContain('peer-placeholder-shown')
    expect(findInput()?.getAttribute('placeholder')).toBe('Merchant or amount')
  })

  describe('mask', () => {
    function mountMaskedTextField(textFieldProps: Record<string, unknown>) {
      const fieldValue = ref(textFieldProps.modelValue as string | undefined)
      const unmaskedFieldValue = ref(textFieldProps.unmasked as string | undefined)
      const appRoot = document.createElement('div')
      document.body.append(appRoot)

      const app = createApp({
        render: () =>
          h(KTextField, {
            'label': 'Card number',
            ...textFieldProps,
            'modelValue': fieldValue.value,
            'onUpdate:modelValue': (nextValue: string | undefined) => {
              fieldValue.value = nextValue
            },
            'unmasked': unmaskedFieldValue.value,
            'onUpdate:unmasked': (nextValue: string | undefined) => {
              unmaskedFieldValue.value = nextValue
            },
          }),
      })
      app.mount(appRoot)
      mountedApps.push(app)

      const fieldInput = appRoot.querySelector('input') as HTMLInputElement

      return { fieldValue, unmaskedFieldValue, fieldInput }
    }

    it('masks what is typed and fills both models', async () => {
      const { fieldValue, unmaskedFieldValue, fieldInput } = mountMaskedTextField({ mask: '#### #### #### ####' })

      fieldInput.focus()
      fieldInput.value = '4970123412341234'
      fieldInput.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }))
      await nextTick()

      expect(fieldInput.value).toBe('4970 1234 1234 1234')
      expect(fieldValue.value).toBe('4970 1234 1234 1234')
      expect(unmaskedFieldValue.value).toBe('4970123412341234')
    })

    it('shows a value given through either model with the mask', async () => {
      expect(mountMaskedTextField({ mask: '##:##', modelValue: '0930' }).fieldInput.value).toBe('09:30')
      expect(mountMaskedTextField({ mask: '+261 ## ## ### ##', unmasked: '341234567' }).fieldInput.value).toBe(
        '+261 34 12 345 67',
      )

      const { fieldValue, fieldInput } = mountMaskedTextField({ mask: '##:##' })
      fieldValue.value = '1845'
      await nextTick()
      await nextTick()

      expect(fieldInput.value).toBe('18:45')
    })
  })
})

describe('KTextField trailing action', () => {
  it('shows the icon of the trailing action before its label', () => {
    const { findTrailingAction } = mountTextField({ trailingActionLabel: 'Copy', trailingActionIcon: Copy })

    expect(findTrailingAction()?.firstElementChild?.tagName.toLowerCase()).toBe('svg')
    expect(findTrailingAction()?.textContent?.trim()).toBe('Copy')
  })

  it('puts the trailing-action slot inside the action button, which keeps emitting its click', () => {
    const emitTrailingActionClick = vi.fn()
    const { findTrailingAction } = mountTextField(
      { onTrailingActionClick: emitTrailingActionClick },
      { 'trailing-action': () => [h(Pencil), h('span', 'Change email')] },
    )

    findTrailingAction()?.click()

    expect(findTrailingAction()?.tagName.toLowerCase()).toBe('button')
    expect(findTrailingAction()?.textContent).toBe('Change email')
    expect(emitTrailingActionClick).toHaveBeenCalledOnce()
  })

  it('disables and dims the trailing action with the field', () => {
    const emitTrailingActionClick = vi.fn()
    const { findInput, findTrailingAction } = mountTextField({
      trailingActionLabel: 'Edit',
      disabled: true,
      onTrailingActionClick: emitTrailingActionClick,
    })

    findTrailingAction()?.click()

    expect(findTrailingAction()?.hasAttribute('disabled')).toBe(true)
    expect(findTrailingAction()?.className).toContain('opacity-50')
    expect(findInput()?.parentElement?.className).toContain('opacity-50')
    expect(emitTrailingActionClick).not.toHaveBeenCalled()
  })

  it('keeps the trailing action clickable and bright on a disabled field', () => {
    const emitTrailingActionClick = vi.fn()
    const { findInput, findTrailingAction } = mountTextField({
      trailingActionLabel: 'Edit',
      disabled: true,
      keepTrailingActionEnabled: true,
      onTrailingActionClick: emitTrailingActionClick,
    })

    findTrailingAction()?.click()

    expect(findInput()?.disabled).toBe(true)
    expect(findInput()?.parentElement?.className).toContain('opacity-50')
    expect(findTrailingAction()?.hasAttribute('disabled')).toBe(false)
    expect(findTrailingAction()?.className).not.toContain('opacity-50')
    expect(emitTrailingActionClick).toHaveBeenCalledOnce()
  })

  it('keeps the link of the trailing action on a disabled field', () => {
    const { findTrailingAction } = mountTextField({
      trailingActionLabel: 'Edit',
      trailingActionHref: '/settings/email',
      disabled: true,
      keepTrailingActionEnabled: true,
    })

    expect(findTrailingAction()?.getAttribute('href')).toBe('/settings/email')
    expect(findTrailingAction()?.hasAttribute('aria-disabled')).toBe(false)
  })

  it('keeps the value clear of the trailing action, whatever its width', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(46)
    const { findInput } = mountTextField({ trailingActionLabel: 'Copy', trailingActionIcon: Copy })
    await nextTick()

    const fieldContainer = findInput()?.parentElement?.parentElement

    expect(fieldContainer?.style.getPropertyValue('--text-field-trailing-action-width')).toBe('46px')
    expect(findInput()?.className).toContain('pr-[calc(var(--text-field-trailing-action-width')
  })
})

describe('KTextField surface', () => {
  it('cuts the label border with the page color, or with the surface given to it', () => {
    expect(mountTextField().findLabel()?.className).toContain('from-canvas')
    expect(mountTextField({ surface: 'widget' }).findLabel()?.className).toContain('from-widget')
  })

  it('takes the surface a parent provides, like a modal', () => {
    const appRoot = document.createElement('div')
    document.body.append(appRoot)

    const app = createApp(
      defineComponent({
        setup() {
          provideSurface('widget')

          return () => h(KTextField, { label: 'Merchant' })
        },
      }),
    )
    app.mount(appRoot)
    mountedApps.push(app)

    expect(appRoot.querySelector('label')?.className).toContain('from-widget')
  })
})
