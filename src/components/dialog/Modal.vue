<script lang="ts">
import type { ClassNameValue } from '../../shared/utils/tv'
import type { DialogContentSlotName } from './dialog-content.theme'
import type { DialogCloseButton, DialogContentSlotProps } from './DialogContent.vue'
import type { ModalSlotName, ModalThemeVariants } from './modal.theme'
import type { DialogSlots } from './useDialog'

export interface ModalProps {
  title?: string
  description?: string
  size?: ModalThemeVariants['size']
  fullscreen?: boolean
  dividers?: boolean
  translucent?: boolean
  close?: DialogCloseButton
  closeLabel?: string
  dismissible?: boolean
  alert?: boolean
  ui?: Partial<Record<ModalSlotName | DialogContentSlotName, ClassNameValue>>
  class?: ClassNameValue
}

export type ModalSlotProps = DialogContentSlotProps

export type ModalSlots = DialogSlots
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue'
import { useKuinaLabel } from '../../shared/composables/useKuinaLabel'
import DialogContent from './DialogContent.vue'
import { modalTheme } from './modal.theme'
import { createDialogTransitionClasses, useDialog } from './useDialog'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ModalProps>(), {
  size: 'md',
  close: true,
  dismissible: true,
})

const emit = defineEmits<{
  closePrevented: []
  afterOpen: []
  afterClose: []
}>()

const isOpen = defineModel<boolean>('open', { default: false })

const resolvedCloseLabel = useKuinaLabel('dialog.close', () => props.closeLabel)

const slots = defineSlots<ModalSlots>()
const panelAttributes = useAttrs()

const {
  dialogId,
  titleId,
  descriptionId,
  hasTitle,
  hasDescription,
  isLayerShown,
  isShaking,
  openDialog,
  closeDialog,
  shakeDialog,
  handlePanelKeydown,
  dismissDialogFromOverlay,
  hideClosedLayer,
  renderDialogTrigger,
} = useDialog({
  isOpen,
  dialogProps: props,
  dialogSlots: slots,
  layerElement: useTemplateRef<HTMLElement>('layerElement'),
  panelElement: useTemplateRef<HTMLElement>('panelElement'),
  onClosePrevented: () => emit('closePrevented'),
})

const modalSlots = computed(() =>
  modalTheme({
    size: props.size,
    fullscreen: props.fullscreen,
    translucent: props.translucent,
    shaking: isShaking.value,
    closing: !isOpen.value,
  }),
)

const overlayTransitionClasses = computed(() => createDialogTransitionClasses(modalSlots.value, props.ui, 'overlay'))

const panelTransitionClasses = computed(() => createDialogTransitionClasses(modalSlots.value, props.ui, 'panel'))

function finishClosing() {
  hideClosedLayer()
  emit('afterClose')
}

defineExpose({ open: openDialog, close: closeDialog, shake: shakeDialog })
</script>

<template>
  <component :is="renderDialogTrigger()" />

  <Teleport to="body">
    <div v-if="isLayerShown" ref="layerElement" :class="modalSlots.layer({ class: ui?.layer })">
      <Transition appear v-bind="overlayTransitionClasses">
        <div
          v-if="isOpen"
          aria-hidden="true"
          :class="modalSlots.overlay({ class: ui?.overlay })"
          @pointerdown.self="dismissDialogFromOverlay"
        />
      </Transition>
      <Transition appear v-bind="panelTransitionClasses" @after-enter="emit('afterOpen')" @after-leave="finishClosing">
        <div
          v-if="isOpen"
          :id="dialogId"
          ref="panelElement"
          v-bind="panelAttributes"
          :role="alert ? 'alertdialog' : 'dialog'"
          aria-modal="true"
          :aria-labelledby="hasTitle ? titleId : undefined"
          :aria-describedby="hasDescription ? descriptionId : undefined"
          tabindex="-1"
          :class="modalSlots.panel({ class: [ui?.panel, props.class] })"
          @keydown="handlePanelKeydown"
        >
          <slot v-if="slots.content" name="content" :close="closeDialog" />
          <DialogContent
            v-else
            :title-id="titleId"
            :description-id="descriptionId"
            :title="title"
            :description="description"
            :dividers="dividers"
            :close="close"
            :close-label="resolvedCloseLabel"
            :ui="ui"
            @close="closeDialog"
          >
            <template v-if="slots.header" #header="headerSlotProps">
              <slot name="header" v-bind="headerSlotProps" />
            </template>
            <template v-if="slots.title" #title>
              <slot name="title" />
            </template>
            <template v-if="slots.description" #description>
              <slot name="description" />
            </template>
            <template v-if="slots.actions" #actions="actionsSlotProps">
              <slot name="actions" v-bind="actionsSlotProps" />
            </template>
            <template v-if="slots.body" #body="bodySlotProps">
              <slot name="body" v-bind="bodySlotProps" />
            </template>
            <template v-if="slots.footer" #footer="footerSlotProps">
              <slot name="footer" v-bind="footerSlotProps" />
            </template>
          </DialogContent>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>
