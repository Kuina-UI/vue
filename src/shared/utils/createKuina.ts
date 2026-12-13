import { type App, computed, type ComputedRef, type InjectionKey, type Plugin, toValue } from 'vue'
import type { KuinaOptions } from '../types/kuina-options'
import type { KuinaLabels } from '../types/labels'

interface KuinaAppSettings {
  locale: ComputedRef<string | undefined>
  labels: ComputedRef<Partial<KuinaLabels>>
}

export const kuinaAppSettingsKey: InjectionKey<KuinaAppSettings> = Symbol('kuinaAppSettings')

/** Create the plugin that gives every Kuina component the locale of the app, and the labels that replace English. */
export function createKuina(kuinaOptions: KuinaOptions = {}): Plugin {
  return {
    install(app: App) {
      app.provide(kuinaAppSettingsKey, {
        locale: computed(() => toValue(kuinaOptions.locale)),
        labels: computed(() => toValue(kuinaOptions.labels) ?? {}),
      })
    },
  }
}
