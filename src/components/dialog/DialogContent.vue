<script lang="ts">
import type { ButtonProps } from '../../elements/button'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { DialogContentSlotName } from './dialog-content.theme'

export type DialogCloseButton = boolean | ButtonProps

export interface DialogContentSlotProps {
  close: () => void
}

export interface DialogContentProps {
  titleId: string
  descriptionId: string
  title?: string
  description?: string
  dividers?: boolean
  close?: DialogCloseButton
  closeLabel: string
  followsHandle?: boolean
  ui?: Partial<Record<DialogContentSlotName, ClassNameValue>>
}
</script>

<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { computed, shallowRef } from 'vue'
import { KButton } from '../../elements/button'
import { dialogContentTheme } from './dialog-content.theme'

const props = withDefaults(defineProps<DialogContentProps>(), {
  close: true,
})

const emit = defineEmits<{
  close: []
}>()

const slots = defineSlots<{
  header?: (headerSlotProps: DialogContentSlotProps) => unknown
  title?: () => unknown
  description?: () => unknown
  actions?: (actionsSlotProps: DialogContentSlotProps) => unknown
  body?: (bodySlotProps: DialogContentSlotProps) => unknown
  footer?: (footerSlotProps: DialogContentSlotProps) => unknown
}>()

const hasTitle = computed(() => Boolean(props.title || slots.title))

const hasDescription = computed(() => Boolean(props.description || slots.description))

const hasHeader = computed(() => Boolean(slots.header || hasTitle.value || hasDescription.value || slots.actions))

const closeButtonProps = computed(() => (typeof props.close === 'object' ? props.close : {}))

const isBodyScrolled = shallowRef(false)

const contentSlots = computed(() =>
  dialogContentTheme({
    dividers: props.dividers,
    hasBody: Boolean(slots.body),
    hasFooter: Boolean(slots.footer),
    hasCloseButton: Boolean(props.close),
    followsHandle: props.followsHandle,
  }),
)

function requestClose() {
  emit('close')
}

function trackBodyScroll(scrollEvent: Event) {
  isBodyScrolled.value = (scrollEvent.currentTarget as HTMLElement).scrollTop > 0
}
</script>

<template>
  <div v-if="hasHeader" :class="contentSlots.header({ class: ui?.header })">
    <slot name="header" :close="requestClose">
      <div :class="contentSlots.headerText({ class: ui?.headerText })">
        <h2 v-if="hasTitle" :id="titleId" :class="contentSlots.title({ class: ui?.title })">
          <slot name="title">{{ title }}</slot>
        </h2>
        <p v-if="hasDescription" :id="descriptionId" :class="contentSlots.description({ class: ui?.description })">
          <slot name="description">{{ description }}</slot>
        </p>
      </div>
      <div v-if="slots.actions" :class="contentSlots.actions({ class: ui?.actions })">
        <slot name="actions" :close="requestClose" />
      </div>
    </slot>
  </div>

  <div
    v-if="slots.body"
    :data-scrolled="isBodyScrolled || undefined"
    :class="contentSlots.body({ class: ui?.body })"
    @scroll.passive="trackBodyScroll"
  >
    <slot name="body" :close="requestClose" />
  </div>

  <div v-if="slots.footer" :class="contentSlots.footer({ class: ui?.footer })">
    <slot name="footer" :close="requestClose" />
  </div>

  <KButton
    v-if="close"
    :label="closeLabel"
    :leading-icon="X"
    variant="ghost"
    color="gray"
    size="sm"
    square
    :pill="false"
    v-bind="closeButtonProps"
    :class="contentSlots.closeButton({ class: ui?.closeButton })"
    @click="requestClose"
  />
</template>
