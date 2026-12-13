<script lang="ts">
import type { ClassNameValue } from '../../shared/utils/tv'
import type { LoadingDotsSlotName } from './loading-dots.theme'

export interface LoadingDotsProps {
  label?: string
  ui?: Partial<Record<LoadingDotsSlotName, ClassNameValue>>
  class?: ClassNameValue
}
</script>

<script setup lang="ts">
import { loadingDotsTheme } from './loading-dots.theme'

import { useKuinaLabel } from '../../shared/composables/useKuinaLabel'

const props = defineProps<LoadingDotsProps>()

const resolvedLabel = useKuinaLabel('loading.label', () => props.label)

const loadingDotsSlots = loadingDotsTheme()
</script>

<template>
  <div role="status" :aria-label="resolvedLabel" :class="loadingDotsSlots.base({ class: [ui?.base, props.class] })">
    <span v-for="dotPosition in 3" :key="dotPosition" />
  </div>
</template>
