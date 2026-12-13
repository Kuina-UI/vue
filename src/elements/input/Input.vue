<script lang="ts">
import type { Component } from 'vue'
import type { MaskOptions } from '../../shared/types/mask'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { InputSlotName, InputThemeVariants } from './input.theme'

export interface InputProps {
  id?: string
  type?: InputThemeVariants['type']
  placeholder?: string
  mask?: MaskOptions
  variant?: InputThemeVariants['variant']
  size?: InputThemeVariants['size']
  pill?: boolean
  align?: InputThemeVariants['align']
  opticallyAlign?: InputThemeVariants['opticallyAlign']
  leadingIcon?: Component
  trailingIcon?: Component
  clearable?: boolean
  clearLabel?: string
  autoSelect?: boolean
  allowAutofillExtensions?: boolean
  invalid?: boolean
  readonly?: boolean
  disabled?: boolean
  ui?: Partial<Record<InputSlotName, ClassNameValue>>
  class?: ClassNameValue
}

export interface InputSlots {
  leading?: () => unknown
  trailing?: () => unknown
}
</script>

<script setup lang="ts">
import { X } from '@lucide/vue'
import { computed, onMounted, useAttrs, useTemplateRef, watch } from 'vue'
import { useKuinaLabel } from '../../shared/composables/useKuinaLabel'
import { useMaskedFieldModel } from '../../shared/composables/useMaskedFieldModel'
import { focusInputFromContainer } from './focusInputFromContainer'
import { inputTheme } from './input.theme'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<InputProps>(), {
  type: 'text',
  variant: 'outline',
  size: 'md',
  pill: true,
  align: 'start',
  allowAutofillExtensions: undefined,
})

const emit = defineEmits<{
  clear: []
}>()

const slots = defineSlots<InputSlots>()

const resolvedClearLabel = useKuinaLabel('input.clear', () => props.clearLabel)

const fieldAttributes = useAttrs()

const fieldValue = defineModel<string>()
const unmaskedFieldValue = defineModel<string>('unmasked')

const { maskedValue, updateMaskedFieldValue } = useMaskedFieldModel(() => props.mask, fieldValue, unmaskedFieldValue)

const inputElement = useTemplateRef<HTMLInputElement>('inputElement')

defineExpose({ inputElement })

const shownFieldValue = computed(() => (props.mask ? maskedValue.value : fieldValue.value) ?? '')

const showsClearButton = computed(
  () => props.clearable && shownFieldValue.value !== '' && !props.disabled && !props.readonly,
)

const inputSlots = computed(() =>
  inputTheme({
    size: props.size,
    variant: props.variant,
    pill: props.pill,
    align: props.align,
    type: props.type,
    opticallyAlign: props.opticallyAlign,
    hasLeadingAdornment: Boolean(slots.leading || props.leadingIcon),
    hasTrailingAdornment: Boolean(slots.trailing || props.trailingIcon || showsClearButton.value),
    hasClearButton: showsClearButton.value,
    invalid: props.invalid,
    disabled: props.disabled,
  }),
)

const fieldInputAttributes = computed(() => ({
  'id': props.id,
  'type': props.type,
  'placeholder': props.placeholder,
  'readonly': props.readonly,
  'disabled': props.disabled,
  'aria-invalid': props.invalid || undefined,
  'class': inputSlots.value.base({ class: props.ui?.base }),
}))

function resolveAutofillPreventionAttributes() {
  const declaresAutofill =
    props.type === 'password' ||
    Boolean(fieldAttributes.name) ||
    (Boolean(fieldAttributes.autocomplete) && fieldAttributes.autocomplete !== 'off')

  if (props.allowAutofillExtensions ?? declaresAutofill) return {}

  return { 'data-lpignore': 'true', 'data-1p-ignore': 'true' }
}

function focusInputFromPressedContainer(pointerEvent: MouseEvent) {
  if (inputElement.value && !props.disabled) focusInputFromContainer(inputElement.value, pointerEvent)
}

function clearFieldValue() {
  fieldValue.value = ''
  if (props.mask) unmaskedFieldValue.value = ''
  emit('clear')
  inputElement.value?.focus()
}

function selectFieldValueWhenAsked() {
  if (props.autoSelect) inputElement.value?.select()
}

onMounted(selectFieldValueWhenAsked)

watch(() => props.autoSelect, selectFieldValueWhenAsked)
</script>

<template>
  <div :class="inputSlots.root({ class: [ui?.root, props.class] })" @mousedown="focusInputFromPressedContainer">
    <span v-if="slots.leading" :class="inputSlots.leading({ class: ui?.leading })">
      <slot name="leading" />
    </span>
    <component :is="leadingIcon" v-else-if="leadingIcon" :class="inputSlots.leadingIcon({ class: ui?.leadingIcon })" />

    <input
      v-if="mask"
      ref="inputElement"
      v-bind="{ ...$attrs, ...fieldInputAttributes, ...resolveAutofillPreventionAttributes() }"
      :value="maskedValue"
      @input="updateMaskedFieldValue"
    />
    <input
      v-else
      ref="inputElement"
      v-bind="{ ...$attrs, ...fieldInputAttributes, ...resolveAutofillPreventionAttributes() }"
      v-model="fieldValue"
    />

    <span v-if="slots.trailing" :class="inputSlots.trailing({ class: ui?.trailing })">
      <slot name="trailing" />
    </span>
    <component
      :is="trailingIcon"
      v-else-if="trailingIcon"
      :class="inputSlots.trailingIcon({ class: ui?.trailingIcon })"
    />

    <button
      v-if="showsClearButton"
      type="button"
      :aria-label="resolvedClearLabel"
      :class="inputSlots.clearButton({ class: ui?.clearButton })"
      @click="clearFieldValue"
    >
      <X :class="inputSlots.clearIcon({ class: ui?.clearIcon })" />
    </button>
  </div>
</template>
