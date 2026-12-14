<script lang="ts">
import type { Component } from 'vue'
import type { MaskOptions } from '../../shared/types/mask'
import type { Surface } from '../../shared/types/surface'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { TextFieldSlotName, TextFieldThemeVariants } from './text-field.theme'

export interface TextFieldProps {
  label: string
  id?: string
  type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number'
  placeholder?: string
  mask?: MaskOptions
  variant?: TextFieldThemeVariants['variant']
  size?: TextFieldThemeVariants['size']
  pill?: boolean
  surface?: Surface
  floatLabel?: TextFieldThemeVariants['floatLabel']
  leadingIcon?: Component
  trailingIcon?: Component
  trailingIconLabel?: string
  trailingActionLabel?: string
  trailingActionHref?: string
  trailingActionIcon?: Component
  keepTrailingActionEnabled?: boolean
  hint?: string
  errorMessage?: string
  invalid?: boolean
  disabled?: boolean
  ui?: Partial<Record<TextFieldSlotName, ClassNameValue>>
  class?: ClassNameValue
}

export interface TextFieldSlots {
  'trailing-action'?: () => unknown
}
</script>

<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'
import { useSurface } from '../../shared/composables/useSurface'
import { computed, useTemplateRef } from 'vue'
import { useFieldDescription } from '../../shared/composables/useFieldDescription'
import { useMaskedFieldModel } from '../../shared/composables/useMaskedFieldModel'
import { textFieldTheme } from './text-field.theme'
import { useElementWidth } from './useElementWidth'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TextFieldProps>(), {
  type: 'text',
  variant: 'outline',
  size: '4xl',
  pill: true,
  floatLabel: 'auto',
})

const emit = defineEmits<{
  trailingIconClick: [event: MouseEvent]
  trailingActionClick: [event: MouseEvent]
}>()

const slots = defineSlots<TextFieldSlots>()

const fieldValue = defineModel<string>()
const unmaskedFieldValue = defineModel<string>('unmasked')

const { maskedValue, updateMaskedFieldValue } = useMaskedFieldModel(() => props.mask, fieldValue, unmaskedFieldValue)

const { fieldId, hintId, errorMessageId, isInvalid, describingElementId } = useFieldDescription(props)

const trailingContent = computed(() => {
  if (props.trailingActionLabel || slots['trailing-action']) return 'action'
  if (!props.trailingIcon) return 'none'
  return props.trailingIconLabel ? 'iconButton' : 'icon'
})

const isTrailingActionDisabled = computed(() => props.disabled && !props.keepTrailingActionEnabled)

const trailingActionElement = useTemplateRef<HTMLElement>('trailingActionElement')

const trailingActionWidth = useElementWidth(trailingActionElement)

const trailingActionWidthStyle = computed(() =>
  trailingActionWidth.value === undefined
    ? undefined
    : { '--text-field-trailing-action-width': `${trailingActionWidth.value}px` },
)

const fieldSurface = useSurface(() => props.surface)

const textFieldSlots = computed(() =>
  textFieldTheme({
    surface: fieldSurface.value,
    variant: props.variant,
    size: props.size,
    pill: props.pill,
    floatLabel: props.floatLabel,
    hasLeadingIcon: Boolean(props.leadingIcon),
    trailingContent: trailingContent.value,
    invalid: isInvalid.value,
    disabled: props.disabled,
    trailingActionDisabled: isTrailingActionDisabled.value,
  }),
)

const fieldInputAttributes = computed(() => ({
  'id': fieldId.value,
  'type': props.type,
  'disabled': props.disabled,
  'aria-describedby': describingElementId.value,
  'aria-invalid': isInvalid.value || undefined,
  'placeholder': props.floatLabel === 'always' ? props.placeholder : ' ',
  'class': textFieldSlots.value.base({ class: props.ui?.base }),
}))

const trailingActionTag = computed(() => (props.trailingActionHref ? 'a' : 'button'))

const trailingActionAttributes = computed(() => {
  if (!props.trailingActionHref) return { type: 'button', disabled: isTrailingActionDisabled.value }

  return isTrailingActionDisabled.value
    ? { 'role': 'link', 'aria-disabled': 'true' }
    : { href: props.trailingActionHref }
})

function emitTrailingActionClick(event: MouseEvent) {
  if (!isTrailingActionDisabled.value) emit('trailingActionClick', event)
}
</script>

<template>
  <div :class="textFieldSlots.root({ class: [ui?.root, props.class] })">
    <div :class="textFieldSlots.container({ class: ui?.container })" :style="trailingActionWidthStyle">
      <div :class="textFieldSlots.field({ class: ui?.field })">
        <input
          v-if="mask"
          v-bind="{ ...$attrs, ...fieldInputAttributes }"
          :value="maskedValue"
          @input="updateMaskedFieldValue"
        />
        <input v-else v-bind="{ ...$attrs, ...fieldInputAttributes }" v-model="fieldValue" />

        <label :for="fieldId" :class="textFieldSlots.label({ class: ui?.label })">{{ label }}</label>

        <component
          :is="leadingIcon"
          v-if="leadingIcon"
          :class="textFieldSlots.leadingIcon({ class: ui?.leadingIcon })"
        />

        <button
          v-if="trailingContent === 'iconButton'"
          type="button"
          :aria-label="trailingIconLabel"
          :disabled="disabled"
          :class="textFieldSlots.trailingIconButton({ class: ui?.trailingIconButton })"
          @click="emit('trailingIconClick', $event)"
        >
          <component :is="trailingIcon" :class="textFieldSlots.trailingIcon({ class: ui?.trailingIcon })" />
        </button>

        <component
          :is="trailingIcon"
          v-else-if="trailingContent === 'icon'"
          :class="textFieldSlots.trailingIcon({ class: ui?.trailingIcon })"
        />
      </div>

      <component
        :is="trailingActionTag"
        v-if="trailingContent === 'action'"
        ref="trailingActionElement"
        v-bind="trailingActionAttributes"
        :class="textFieldSlots.trailingAction({ class: ui?.trailingAction })"
        @click="emitTrailingActionClick"
      >
        <slot name="trailing-action">
          <component
            :is="trailingActionIcon"
            v-if="trailingActionIcon"
            :class="textFieldSlots.trailingActionIcon({ class: ui?.trailingActionIcon })"
          />
          {{ trailingActionLabel }}
        </slot>
      </component>
    </div>

    <p v-if="errorMessage" :id="errorMessageId" :class="textFieldSlots.errorMessage({ class: ui?.errorMessage })">
      <CircleAlert :class="textFieldSlots.errorIcon({ class: ui?.errorIcon })" />
      {{ errorMessage }}
    </p>

    <p v-else-if="hint" :id="hintId" :class="textFieldSlots.hint({ class: ui?.hint })">{{ hint }}</p>
  </div>
</template>
