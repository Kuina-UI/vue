import { afterEach, describe, expect, it } from 'vitest'
import { type App, createApp, defineComponent, h, nextTick, type Plugin, ref } from 'vue'
import { useKuinaLabel } from '../composables/useKuinaLabel'
import { useKuinaLocale } from '../composables/useKuinaLocale'
import { createKuina } from './createKuina'

const mountedApps: App[] = []

const KuinaSettingsReader = defineComponent({
  props: { closeLabel: String, locale: String },
  setup(readerProps) {
    const resolvedCloseLabel = useKuinaLabel('dialog.close', () => readerProps.closeLabel)
    const resolvedPageCountLabel = useKuinaLabel('pagination.pageCount')
    const resolvedLocale = useKuinaLocale(() => readerProps.locale)

    return () =>
      h(
        'button',
        { 'aria-label': resolvedCloseLabel.value, 'lang': resolvedLocale.value },
        resolvedPageCountLabel.value(3),
      )
  },
})

function mountSettingsReader(readerProps: { closeLabel?: string; locale?: string } = {}, kuinaPlugin?: Plugin) {
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({ render: () => h(KuinaSettingsReader, readerProps) })
  if (kuinaPlugin) app.use(kuinaPlugin)
  app.mount(appRoot)
  mountedApps.push(app)

  return appRoot.querySelector('button')!
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
})

describe('createKuina', () => {
  it('leaves the English labels and no locale to an app that does not install it', () => {
    const settingsReader = mountSettingsReader()

    expect(settingsReader.getAttribute('aria-label')).toBe('Close')
    expect(settingsReader.textContent).toBe('of 3')
    expect(settingsReader.hasAttribute('lang')).toBe(false)
  })

  it('replaces the English labels with the ones the app gives, and keeps English for the others', () => {
    const settingsReader = mountSettingsReader(
      {},
      createKuina({ locale: 'fr-FR', labels: { 'pagination.pageCount': (pageCount) => `sur ${pageCount}` } }),
    )

    expect(settingsReader.getAttribute('aria-label')).toBe('Close')
    expect(settingsReader.textContent).toBe('sur 3')
    expect(settingsReader.getAttribute('lang')).toBe('fr-FR')
  })

  it('lets the own prop of a component win over what the app gives', () => {
    const settingsReader = mountSettingsReader(
      { closeLabel: 'Dismiss', locale: 'de-DE' },
      createKuina({ locale: 'fr-FR', labels: { 'dialog.close': 'Fermer' } }),
    )

    expect(settingsReader.getAttribute('aria-label')).toBe('Dismiss')
    expect(settingsReader.getAttribute('lang')).toBe('de-DE')
  })

  it('follows the labels and the locale of the app when its language changes', async () => {
    const appLanguage = ref<'en' | 'fr'>('en')
    const settingsReader = mountSettingsReader(
      {},
      createKuina({
        locale: () => (appLanguage.value === 'fr' ? 'fr-FR' : 'en-US'),
        labels: () => (appLanguage.value === 'fr' ? { 'dialog.close': 'Fermer' } : {}),
      }),
    )

    expect(settingsReader.getAttribute('aria-label')).toBe('Close')

    appLanguage.value = 'fr'
    await nextTick()

    expect(settingsReader.getAttribute('aria-label')).toBe('Fermer')
    expect(settingsReader.getAttribute('lang')).toBe('fr-FR')
  })
})
