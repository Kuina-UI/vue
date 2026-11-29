<script lang="ts">
import type { ClassNameValue } from '../../shared/utils/tv'
import type { SeparatorSlotName } from './separator.theme'

export interface SeparatorProps {
  label?: string
  ui?: Partial<Record<SeparatorSlotName, ClassNameValue>>
  class?: ClassNameValue
}
</script>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import { separatorTheme } from './separator.theme'

const props = defineProps<SeparatorProps>()

const separatorSlots = useSlots()

const hasLabel = computed(() => Boolean(props.label || separatorSlots.default))

const separatorThemeSlots = separatorTheme()
</script>

<template>
  <div :role="hasLabel ? undefined : 'separator'" :class="separatorThemeSlots.root({ class: [ui?.root, props.class] })">
    <span :class="separatorThemeSlots.line({ class: ui?.line })" />
    <template v-if="hasLabel">
      <span :class="separatorThemeSlots.label({ class: ui?.label })">
        <slot>{{ label }}</slot>
      </span>
      <span :class="separatorThemeSlots.line({ class: ui?.line })" />
    </template>
  </div>
</template>
