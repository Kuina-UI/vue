import {
  cloneVNode,
  type ComponentPublicInstance,
  computed,
  createCommentVNode,
  type Ref,
  shallowRef,
  useId,
  type VNode,
  watch,
} from 'vue'
import { useModalLayer } from '../../shared/composables/useModalLayer'
import { provideSurface } from '../../shared/composables/useSurface'
import { createShortcutHandler } from '../../shared/utils/createShortcutHandler'
import { findFirstRenderedVNode } from '../../shared/utils/findFirstRenderedVNode'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { DialogContentSlotProps } from './DialogContent.vue'

export interface DialogSlots {
  default?: () => VNode[]
  header?: (headerSlotProps: DialogContentSlotProps) => unknown
  title?: () => unknown
  description?: () => unknown
  actions?: (actionsSlotProps: DialogContentSlotProps) => unknown
  body?: (bodySlotProps: DialogContentSlotProps) => unknown
  footer?: (footerSlotProps: DialogContentSlotProps) => unknown
  content?: (contentSlotProps: DialogContentSlotProps) => unknown
}

export interface DialogOptions {
  isOpen: Ref<boolean>
  dialogProps: { title?: string; description?: string; dismissible: boolean }
  dialogSlots: DialogSlots
  layerElement: Readonly<Ref<HTMLElement | null>>
  panelElement: Readonly<Ref<HTMLElement | null>>
  onClosePrevented: () => void
}

type TransitionedDialogPart = 'overlay' | 'panel'

type DialogTransitionSlotName = `${TransitionedDialogPart}${'Entering' | 'Leaving' | 'Hidden'}`

/** Turn the entering, leaving and hidden classes of a dialog part into the classes of its Vue transition. */
export function createDialogTransitionClasses(
  themeSlots: Record<DialogTransitionSlotName, (slotProps?: { class?: ClassNameValue }) => string>,
  dialogUi: Partial<Record<DialogTransitionSlotName, ClassNameValue>> | undefined,
  transitionedPart: TransitionedDialogPart,
) {
  const hiddenClasses = themeSlots[`${transitionedPart}Hidden`]({ class: dialogUi?.[`${transitionedPart}Hidden`] })

  return {
    enterFromClass: hiddenClasses,
    enterActiveClass: themeSlots[`${transitionedPart}Entering`]({ class: dialogUi?.[`${transitionedPart}Entering`] }),
    enterToClass: '',
    leaveFromClass: '',
    leaveActiveClass: themeSlots[`${transitionedPart}Leaving`]({ class: dialogUi?.[`${transitionedPart}Leaving`] }),
    leaveToClass: hiddenClasses,
  }
}

/** Run what a modal and a drawer share: their trigger, their layer above the page and the ways to close them. */
export function useDialog(dialogOptions: DialogOptions) {
  const { isOpen, dialogProps, dialogSlots } = dialogOptions
  const dialogId = useId()
  const triggerElement = shallowRef<HTMLElement>()
  const isShaking = shallowRef(false)
  const isLayerShown = shallowRef(isOpen.value)

  provideSurface('widget')

  useModalLayer({
    isOpen,
    layerElement: dialogOptions.layerElement,
    panelElement: dialogOptions.panelElement,
    returnFocusTarget: () => triggerElement.value,
    isPageScrollLocked: isLayerShown,
  })

  watch(isOpen, (isNowOpen) => {
    if (isNowOpen) isLayerShown.value = true
  })

  const hasTitle = computed(() => !dialogSlots.content && Boolean(dialogProps.title || dialogSlots.title))

  const hasDescription = computed(
    () => !dialogSlots.content && Boolean(dialogProps.description || dialogSlots.description),
  )

  function openDialog() {
    isOpen.value = true
  }

  function closeDialog() {
    isOpen.value = false
  }

  function shakeDialog() {
    isShaking.value = false
    requestAnimationFrame(() => {
      isShaking.value = true
    })
  }

  function dismissDialog() {
    if (dialogProps.dismissible) {
      closeDialog()
      return
    }

    dialogOptions.onClosePrevented()
    shakeDialog()
  }

  const dismissDialogFromKeys = createShortcutHandler({
    escape: { handler: dismissDialog, allowInEditable: true },
  })

  function handlePanelKeydown(keyboardEvent: KeyboardEvent) {
    if (!keyboardEvent.defaultPrevented) dismissDialogFromKeys(keyboardEvent)
  }

  function dismissDialogFromOverlay(pointerEvent: PointerEvent) {
    if (pointerEvent.button !== 0) return

    pointerEvent.preventDefault()
    dismissDialog()
  }

  function hideClosedLayer() {
    if (!isOpen.value) isLayerShown.value = false
  }

  function captureTriggerElement(triggerReference: Element | ComponentPublicInstance | null) {
    const triggerRoot = triggerReference instanceof Element ? triggerReference : triggerReference?.$el

    triggerElement.value = triggerRoot instanceof HTMLElement ? triggerRoot : undefined
  }

  function renderDialogTrigger() {
    const triggerVNode = findFirstRenderedVNode(dialogSlots.default?.() ?? [])

    if (!triggerVNode) return createCommentVNode('')

    return cloneVNode(
      triggerVNode,
      {
        'ref': captureTriggerElement,
        'aria-haspopup': 'dialog',
        'aria-expanded': isOpen.value,
        'aria-controls': isOpen.value ? dialogId : undefined,
        'onClick': openDialog,
      },
      true,
    )
  }

  return {
    dialogId,
    titleId: `${dialogId}-title`,
    descriptionId: `${dialogId}-description`,
    hasTitle,
    hasDescription,
    isLayerShown,
    isShaking,
    openDialog,
    closeDialog,
    shakeDialog,
    dismissDialog,
    handlePanelKeydown,
    dismissDialogFromOverlay,
    hideClosedLayer,
    renderDialogTrigger,
  }
}
