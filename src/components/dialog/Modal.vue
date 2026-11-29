<script lang="ts">
import type { VNode } from 'vue'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { DialogContentSlotName } from './dialog-content.theme'
import type { DialogCloseButton, DialogContentSlotProps } from './DialogContent.vue'
import type { ModalSlotName, ModalThemeVariants } from './modal.theme'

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

export interface ModalSlots {
  default?: () => VNode[]
  header?: (headerSlotProps: ModalSlotProps) => unknown
  title?: () => unknown
  description?: () => unknown
  actions?: (actionsSlotProps: ModalSlotProps) => unknown
  body?: (bodySlotProps: ModalSlotProps) => unknown
  footer?: (footerSlotProps: ModalSlotProps) => unknown
  content?: (contentSlotProps: ModalSlotProps) => unknown
}
</script>

<script setup lang="ts">
import {
  cloneVNode,
  type ComponentPublicInstance,
  computed,
  createCommentVNode,
  shallowRef,
  useAttrs,
  useId,
  useTemplateRef,
} from 'vue'
import { useModalLayer } from '../../shared/composables/useModalLayer'
import { provideSurface } from '../../shared/composables/useSurface'
import { createShortcutHandler } from '../../shared/utils/createShortcutHandler'
import { findFirstRenderedVNode } from '../../shared/utils/findFirstRenderedVNode'
import DialogContent from './DialogContent.vue'
import { modalTheme } from './modal.theme'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ModalProps>(), {
  size: 'md',
  close: true,
  closeLabel: 'Close',
  dismissible: true,
})

const emit = defineEmits<{
  closePrevented: []
  afterOpen: []
  afterClose: []
}>()

const isOpen = defineModel<boolean>('open', { default: false })

const slots = defineSlots<ModalSlots>()
const panelAttributes = useAttrs()

const modalId = useId()
const titleId = `${modalId}-title`
const descriptionId = `${modalId}-description`
const layerElement = useTemplateRef<HTMLElement>('layerElement')
const panelElement = useTemplateRef<HTMLElement>('panelElement')
const triggerElement = shallowRef<HTMLElement>()
const isShaking = shallowRef(false)

provideSurface('widget')

useModalLayer({ isOpen, layerElement, panelElement, returnFocusTarget: () => triggerElement.value })

const modalSlots = computed(() =>
  modalTheme({
    size: props.size,
    fullscreen: props.fullscreen,
    translucent: props.translucent,
    shaking: isShaking.value,
  }),
)

const hasTitle = computed(() => !slots.content && Boolean(props.title || slots.title))

const hasDescription = computed(() => !slots.content && Boolean(props.description || slots.description))

function openModal() {
  isOpen.value = true
}

function closeModal() {
  isOpen.value = false
}

function shakeModal() {
  isShaking.value = false
  requestAnimationFrame(() => {
    isShaking.value = true
  })
}

function dismissModal() {
  if (props.dismissible) {
    closeModal()
    return
  }

  emit('closePrevented')
  shakeModal()
}

const dismissModalFromKeys = createShortcutHandler({
  escape: { handler: dismissModal, allowInEditable: true },
})

function handlePanelKeydown(keyboardEvent: KeyboardEvent) {
  if (!keyboardEvent.defaultPrevented) dismissModalFromKeys(keyboardEvent)
}

function dismissModalFromOverlay(pointerEvent: PointerEvent) {
  if (pointerEvent.button === 0) dismissModal()
}

function captureTriggerElement(triggerReference: Element | ComponentPublicInstance | null) {
  const triggerRoot = triggerReference instanceof Element ? triggerReference : triggerReference?.$el

  triggerElement.value = triggerRoot instanceof HTMLElement ? triggerRoot : undefined
}

function renderModalTrigger() {
  const triggerVNode = findFirstRenderedVNode(slots.default?.() ?? [])

  if (!triggerVNode) return createCommentVNode('')

  return cloneVNode(
    triggerVNode,
    {
      'ref': captureTriggerElement,
      'aria-haspopup': 'dialog',
      'aria-expanded': isOpen.value,
      'aria-controls': isOpen.value ? modalId : undefined,
      'onClick': openModal,
    },
    true,
  )
}

defineExpose({ open: openModal, close: closeModal, shake: shakeModal })
</script>

<template>
  <component :is="renderModalTrigger()" />

  <Teleport to="body">
    <Transition
      :leave-active-class="modalSlots.layerLeaving({ class: ui?.layerLeaving })"
      :leave-to-class="modalSlots.layerLeft({ class: ui?.layerLeft })"
      @after-enter="emit('afterOpen')"
      @after-leave="emit('afterClose')"
    >
      <div v-if="isOpen" ref="layerElement" :class="modalSlots.layer({ class: ui?.layer })">
        <div
          aria-hidden="true"
          :class="modalSlots.overlay({ class: ui?.overlay })"
          @pointerdown.self="dismissModalFromOverlay"
        />
        <div
          :id="modalId"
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
          <slot v-if="slots.content" name="content" :close="closeModal" />
          <DialogContent
            v-else
            :title-id="titleId"
            :description-id="descriptionId"
            :title="title"
            :description="description"
            :dividers="dividers"
            :close="close"
            :close-label="closeLabel"
            :ui="ui"
            @close="closeModal"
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
      </div>
    </Transition>
  </Teleport>
</template>
