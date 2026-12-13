import type { MaybeRefOrGetter } from 'vue'
import type { KuinaLabels } from './labels'

export interface KuinaOptions {
  locale?: MaybeRefOrGetter<string | undefined>
  labels?: MaybeRefOrGetter<Partial<KuinaLabels>>
}
