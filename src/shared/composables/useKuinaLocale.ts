import { computed, inject } from 'vue'
import { kuinaAppSettingsKey } from '../utils/createKuina'

/** Read the locale of a component: its own prop, then the locale the app gives through createKuina. */
export function useKuinaLocale(ownLocale: () => string | undefined) {
  const kuinaAppSettings = inject(kuinaAppSettingsKey, null)

  return computed(() => ownLocale() ?? kuinaAppSettings?.locale.value)
}
