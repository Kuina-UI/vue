<script lang="ts">
import type { ClassNameValue } from '../../shared/utils/tv'
import type { LoadingIndicatorSlotName } from './loading-indicator.theme'

export interface LoadingIndicatorProps {
  label?: string
  ui?: Partial<Record<LoadingIndicatorSlotName, ClassNameValue>>
  class?: ClassNameValue
}
</script>

<script setup lang="ts">
import { loadingIndicatorTheme } from './loading-indicator.theme'

import { useKuinaLabel } from '../../shared/composables/useKuinaLabel'

const props = defineProps<LoadingIndicatorProps>()

const resolvedLabel = useKuinaLabel('loading.label', () => props.label)

const loadingIndicatorSlots = loadingIndicatorTheme()
</script>

<template>
  <div
    role="status"
    :aria-label="resolvedLabel"
    :class="loadingIndicatorSlots.base({ class: [ui?.base, props.class] })"
  />
</template>
