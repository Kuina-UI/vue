<script lang="ts">
import type { ClassNameValue } from '../../shared/utils/tv'
import type { DialogContentSlotName } from './dialog-content.theme'
import type { DialogCloseButton, DialogContentSlotProps } from './DialogContent.vue'
import type { DrawerSlotName, DrawerThemeVariants } from './drawer.theme'
import type { DialogSlots } from './useDialog'

export interface DrawerProps {
  title?: string
  description?: string
  side?: DrawerThemeVariants['side']
  size?: DrawerThemeVariants['size']
  inset?: boolean
  handle?: boolean
  swipeToClose?: boolean
  dividers?: boolean
  translucent?: boolean
  close?: DialogCloseButton
  closeLabel?: string
  dismissible?: boolean
  ui?: Partial<Record<DrawerSlotName | DialogContentSlotName, ClassNameValue>>
  class?: ClassNameValue
}

export type DrawerSlotProps = DialogContentSlotProps

export type DrawerSlots = DialogSlots
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue'
import { useSwipeToDismiss } from '../../shared/composables/useSwipeToDismiss'
import { useKuinaLabel } from '../../shared/composables/useKuinaLabel'
import DialogContent from './DialogContent.vue'
import { drawerTheme } from './drawer.theme'
import { createDialogTransitionClasses, useDialog } from './useDialog'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DrawerProps>(), {
  side: 'end',
  size: 'md',
  handle: undefined,
  swipeToClose: true,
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

const slots = defineSlots<DrawerSlots>()
const panelAttributes = useAttrs()
const panelElement = useTemplateRef<HTMLElement>('panelElement')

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
  panelElement,
  onClosePrevented: () => emit('closePrevented'),
})

const isSwipeable = computed(() => props.swipeToClose && props.dismissible)

const { startSwipe } = useSwipeToDismiss({
  panelElement,
  swipeEdge: () => props.side,
  isEnabled: isSwipeable,
  onDismiss: closeDialog,
})

const showsHandle = computed(() => props.handle ?? (props.side === 'top' || props.side === 'bottom'))

const showsHandleAboveContent = computed(() => showsHandle.value && props.side !== 'top')

const drawerSlots = computed(() =>
  drawerTheme({
    side: props.side,
    size: props.size,
    inset: props.inset,
    swipeable: isSwipeable.value,
    translucent: props.translucent,
    shaking: isShaking.value,
    closing: !isOpen.value,
  }),
)

const contentUi = computed(() => ({ ...props.ui, body: drawerSlots.value.body({ class: props.ui?.body }) }))

const overlayTransitionClasses = computed(() => createDialogTransitionClasses(drawerSlots.value, props.ui, 'overlay'))

const panelTransitionClasses = computed(() => createDialogTransitionClasses(drawerSlots.value, props.ui, 'panel'))

function finishClosing() {
  hideClosedLayer()
  emit('afterClose')
}

defineExpose({ open: openDialog, close: closeDialog, shake: shakeDialog })
</script>

<template>
  <component :is="renderDialogTrigger()" />

  <Teleport to="body">
    <div v-if="isLayerShown" ref="layerElement" :class="drawerSlots.layer({ class: ui?.layer })">
      <Transition appear v-bind="overlayTransitionClasses">
        <div
          v-if="isOpen"
          aria-hidden="true"
          :class="drawerSlots.overlay({ class: ui?.overlay })"
          @pointerdown.self="dismissDialogFromOverlay"
        />
      </Transition>
      <Transition appear v-bind="panelTransitionClasses" @after-enter="emit('afterOpen')" @after-leave="finishClosing">
        <div
          v-if="isOpen"
          :id="dialogId"
          ref="panelElement"
          v-bind="panelAttributes"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="hasTitle ? titleId : undefined"
          :aria-describedby="hasDescription ? descriptionId : undefined"
          tabindex="-1"
          :class="drawerSlots.panel({ class: [ui?.panel, props.class] })"
          @keydown="handlePanelKeydown"
          @pointerdown="startSwipe"
        >
          <div v-if="showsHandleAboveContent" aria-hidden="true" :class="drawerSlots.handle({ class: ui?.handle })" />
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
            :follows-handle="showsHandleAboveContent"
            :ui="contentUi"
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
          <div
            v-if="showsHandle && !showsHandleAboveContent"
            aria-hidden="true"
            :class="drawerSlots.handle({ class: ui?.handle })"
          />
        </div>
      </Transition>
    </div>
  </Teleport>
</template>
