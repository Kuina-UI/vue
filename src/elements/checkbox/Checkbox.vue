<script lang="ts">
import type { ClassNameValue } from '../../shared/utils/tv'
import type { CheckboxSlotName, CheckboxThemeVariants } from './checkbox.theme'

export interface CheckboxProps {
  label: string
  indeterminate?: boolean
  hideLabel?: boolean
  color?: CheckboxThemeVariants['color'] | (string & {})
  labelPosition?: CheckboxThemeVariants['labelPosition']
  ui?: Partial<Record<CheckboxSlotName, ClassNameValue>>
  class?: ClassNameValue
}
</script>

<script setup lang="ts">
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import { useCustomColor } from '../../shared/composables/useCustomColor'
import { checkboxTheme } from './checkbox.theme'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<CheckboxProps>(), {
  color: 'neutral',
  labelPosition: 'end',
})

const isChecked = defineModel<boolean>({ default: false })

const { themeColor, customColorVariable } = useCustomColor(() => props.color, checkboxTheme.variants.color)

const checkboxSlots = computed(() => checkboxTheme({ color: themeColor.value, labelPosition: props.labelPosition }))

const checkboxInput = useTemplateRef<HTMLInputElement>('checkboxInput')

onMounted(() => {
  watch(
    [isChecked, () => props.indeterminate],
    () => {
      if (checkboxInput.value) checkboxInput.value.indeterminate = props.indeterminate
    },
    { immediate: true, flush: 'post' },
  )
})
</script>

<template>
  <label :class="checkboxSlots.root({ class: [ui?.root, props.class] })" :style="customColorVariable">
    <span :class="checkboxSlots.base({ class: ui?.base })">
      <input
        ref="checkboxInput"
        v-bind="$attrs"
        v-model="isChecked"
        :checked="isChecked"
        type="checkbox"
        class="peer sr-only"
      />
      <span aria-hidden="true" :class="checkboxSlots.checkMark({ class: ui?.checkMark })" />
      <span aria-hidden="true" :class="checkboxSlots.indeterminateMark({ class: ui?.indeterminateMark })" />
    </span>
    <span v-if="hideLabel" class="sr-only">{{ label }}</span>
    <template v-else>{{ label }}</template>
  </label>
</template>
