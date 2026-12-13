import { computed, inject } from 'vue'
import type { KuinaLabelKey, KuinaLabels } from '../types/labels'
import { kuinaAppSettingsKey } from '../utils/createKuina'
import { kuinaEnglishLabels } from '../utils/kuinaEnglishLabels'

/** Read a label of a component: its own prop, then the one the app gives through createKuina, then the English one. */
export function useKuinaLabel<LabelKey extends KuinaLabelKey>(
  labelKey: LabelKey,
  ownLabel: () => KuinaLabels[LabelKey] | undefined = () => undefined,
) {
  const kuinaAppSettings = inject(kuinaAppSettingsKey, null)

  return computed<KuinaLabels[LabelKey]>(
    () => ownLabel() ?? kuinaAppSettings?.labels.value[labelKey] ?? kuinaEnglishLabels[labelKey],
  )
}
