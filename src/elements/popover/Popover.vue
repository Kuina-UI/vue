<script lang="ts">
import type { VNode } from 'vue'
import type {
  FloatingAlign,
  FloatingAnchor,
  FloatingPoint,
  FloatingSide,
  FloatingStrategy,
} from '../../shared/types/floating-position'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { PopoverSlotName } from './popover.theme'

export interface PopoverProps {
  label?: string
  anchor?: FloatingAnchor | FloatingPoint
  showOnHover?: boolean
  hoverOpenDelay?: number
  side?: FloatingSide
  align?: FloatingAlign
  sideOffset?: number
  alignOffset?: number
  width?: number | 'auto'
  minWidth?: number | 'auto'
  maxWidth?: number
  translucent?: boolean
  autoFocus?: boolean
  avoidCollisions?: boolean
  strategy?: FloatingStrategy
  ui?: Partial<Record<PopoverSlotName, ClassNameValue>>
  class?: ClassNameValue
}

export interface PopoverContentSlotProps {
  close: () => void
  shake: () => void
}

export interface PopoverSlots {
  default?: () => VNode[]
  content?: (contentSlotProps: PopoverContentSlotProps) => VNode[]
}
</script>

<script setup lang="ts">
import {
  cloneVNode,
  type ComponentPublicInstance,
  computed,
  createCommentVNode,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useAttrs,
  useId,
  useTemplateRef,
  watch,
} from 'vue'
import { useDismissOnOutsidePointerDown } from '../../shared/composables/useDismissOnOutsidePointerDown'
import { useFloatingPosition } from '../../shared/composables/useFloatingPosition'
import { usePointerGraceArea } from '../../shared/composables/usePointerGraceArea'
import { useShortcuts } from '../../shared/composables/useShortcuts'
import { createShortcutHandler } from '../../shared/utils/createShortcutHandler'
import { findFirstRenderedVNode } from '../../shared/utils/findFirstRenderedVNode'
import { flipFloatingPosition } from '../../shared/utils/flipFloatingPosition'
import { isFloatingPoint, resolveFloatingAnchor } from '../../shared/utils/resolveFloatingAnchor'
import { shiftFloatingPosition } from '../../shared/utils/shiftFloatingPosition'
import { popoverTheme } from './popover.theme'
import {
  isInFloatingLayerAbove,
  isTopmostOpenPopover,
  registerOpenPopover,
  unregisterOpenPopover,
} from './popoverLayers'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<PopoverProps>(), {
  hoverOpenDelay: 150,
  side: 'bottom',
  align: 'center',
  width: 'auto',
  minWidth: 300,
  maxWidth: 700,
  autoFocus: true,
  avoidCollisions: true,
  strategy: 'absolute',
})

const isOpen = defineModel<boolean>('open', { default: false })

const slots = defineSlots<PopoverSlots>()
const forwardedTriggerAttributes = useAttrs()

const viewportCollisionPadding = 20
const unintentionalClickDuration = 500
const triggerBlurSettleDuration = 50
const focusableElementSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

const popoverId = useId()
const popoverKey = Symbol('popover')
const triggerElement = shallowRef<HTMLElement>()
const popoverPanel = useTemplateRef<HTMLElement>('popoverPanel')
const isShaking = shallowRef(false)
let hoverOpenTimer: ReturnType<typeof setTimeout> | undefined
let clickToCloseTimer: ReturnType<typeof setTimeout> | undefined
let isClickToCloseHeldBack = false
let hasPointerMoveOpenedPopover = false
let hasFocusEnteredWithTab = false
let elementFocusedBeforeOpen: HTMLElement | undefined

const isAnchoredToPoint = computed(() => Boolean(props.anchor && isFloatingPoint(props.anchor)))

const floatingAnchor = computed(() => (props.anchor ? resolveFloatingAnchor(props.anchor) : triggerElement.value))

const hoverTargetElement = computed(() => findAnchorElement() ?? triggerElement.value)

const resolvedSideOffset = computed(() => props.sideOffset ?? (isAnchoredToPoint.value ? 0 : 8))

const resolvedAlignOffset = computed(
  () => props.alignOffset ?? (isAnchoredToPoint.value || props.align === 'center' ? 0 : -5),
)

function findAnchorElement() {
  return props.anchor instanceof HTMLElement ? props.anchor : undefined
}

const { floatingStyles, isPositioned } = useFloatingPosition(floatingAnchor, popoverPanel, {
  open: isOpen,
  side: () => props.side,
  align: () => props.align,
  sideOffset: resolvedSideOffset,
  alignOffset: resolvedAlignOffset,
  strategy: () => props.strategy,
  positionModifiers: () =>
    props.avoidCollisions
      ? [flipFloatingPosition(viewportCollisionPadding), shiftFloatingPosition(viewportCollisionPadding)]
      : [],
})

const popoverSlots = computed(() => popoverTheme({ translucent: props.translucent, shaking: isShaking.value }))

const panelStyles = computed(() => ({
  ...floatingStyles.value,
  width: props.width === 'auto' ? undefined : `${props.width}px`,
  minWidth: props.minWidth === 'auto' ? undefined : `${props.minWidth}px`,
  maxWidth: `min(${props.maxWidth}px, calc(100vw - ${viewportCollisionPadding * 2}px))`,
}))

function holdBackClickToClose(isNowOpen: boolean) {
  clearTimeout(clickToCloseTimer)
  isClickToCloseHeldBack = isNowOpen && props.showOnHover

  if (isClickToCloseHeldBack) {
    clickToCloseTimer = setTimeout(() => {
      isClickToCloseHeldBack = false
    }, unintentionalClickDuration)
  }
}

function openPopover() {
  clearTimeout(hoverOpenTimer)

  if (isOpen.value) return

  isOpen.value = true
  holdBackClickToClose(true)
}

function closePopover({ restoreFocus }: { restoreFocus: boolean }) {
  clearTimeout(hoverOpenTimer)

  if (!isOpen.value) return

  const returnsFocus = props.showOnHover ? hasFocusEnteredWithTab : restoreFocus
  const focusReturnElement = triggerElement.value ?? elementFocusedBeforeOpen

  isShaking.value = false
  hasFocusEnteredWithTab = false
  isOpen.value = false
  holdBackClickToClose(false)

  if (returnsFocus) focusReturnElement?.focus()
}

function closePopoverFromContent() {
  closePopover({ restoreFocus: true })
}

function shakePopover() {
  isShaking.value = false
  requestAnimationFrame(() => {
    isShaking.value = true
  })
}

function findFocusableElements(containerElement: HTMLElement) {
  return [...containerElement.querySelectorAll<HTMLElement>(focusableElementSelector)]
}

function isInsidePopover(pageNode: Node) {
  const panel = popoverPanel.value

  return (
    Boolean(triggerElement.value?.contains(pageNode)) ||
    Boolean(panel?.contains(pageNode)) ||
    Boolean(panel && isInFloatingLayerAbove(panel, pageNode))
  )
}

function closePopoverOnEscape(keyboardEvent: KeyboardEvent) {
  if (keyboardEvent.defaultPrevented || !isTopmostOpenPopover(popoverKey)) return

  keyboardEvent.preventDefault()
  closePopover({ restoreFocus: true })
}

function moveFocusIntoHoverPopover(keyboardEvent: KeyboardEvent) {
  const panel = popoverPanel.value

  if (!panel || (document.activeElement && panel.contains(document.activeElement))) return

  const [firstFocusableElement] = findFocusableElements(panel)

  if (!firstFocusableElement) return

  keyboardEvent.preventDefault()
  firstFocusableElement.focus()
  hasFocusEnteredWithTab = true
}

useShortcuts(
  { escape: { handler: closePopoverOnEscape, preventDefault: false, allowInEditable: true } },
  { enabled: isOpen },
)

useShortcuts(
  { tab: { handler: moveFocusIntoHoverPopover, preventDefault: false, allowInEditable: true } },
  { enabled: () => isOpen.value && props.showOnHover },
)

const { isPointerInTransit } = usePointerGraceArea(hoverTargetElement, popoverPanel, {
  active: () => props.showOnHover && isOpen.value,
  onPointerLeaveArea: () => closePopover({ restoreFocus: false }),
})

useDismissOnOutsidePointerDown([triggerElement, popoverPanel], {
  active: isOpen,
  onDismiss: (pointerEvent) => {
    if (pointerEvent.target instanceof Node && isInsidePopover(pointerEvent.target)) return

    closePopover({ restoreFocus: false })
  },
})

const loopFocusFromPanelBackwards = createShortcutHandler({
  'shift+tab': {
    handler: (keyboardEvent) => {
      const panel = popoverPanel.value

      if (!panel || keyboardEvent.target !== panel) return

      keyboardEvent.preventDefault()
      findFocusableElements(panel).at(-1)?.focus()
    },
    preventDefault: false,
  },
})

function closePopoverWhenFocusLeaves(focusEvent: FocusEvent) {
  const nextFocusedElement = focusEvent.relatedTarget

  if (nextFocusedElement instanceof Node && !isInsidePopover(nextFocusedElement)) {
    closePopover({ restoreFocus: false })
  }
}

function togglePopoverFromTrigger(clickEvent: MouseEvent) {
  if (clickEvent.defaultPrevented || isClickToCloseHeldBack) return

  if (isOpen.value) closePopover({ restoreFocus: false })
  else openPopover()
}

function openPopoverOnHoverPointerMove(pointerMoveEvent: PointerEvent) {
  if (pointerMoveEvent.pointerType === 'touch' || hasPointerMoveOpenedPopover || isPointerInTransit.value) return

  hasPointerMoveOpenedPopover = true
  hoverOpenTimer = setTimeout(openPopover, props.hoverOpenDelay)
}

function cancelHoverOpenOnPointerLeave() {
  clearTimeout(hoverOpenTimer)
  hasPointerMoveOpenedPopover = false
}

function closePopoverWhenHoverTargetBlurs() {
  setTimeout(() => {
    const focusedElement = document.activeElement

    if (focusedElement && popoverPanel.value?.contains(focusedElement)) return

    closePopover({ restoreFocus: false })
  }, triggerBlurSettleDuration)
}

function captureTriggerElement(triggerReference: Element | ComponentPublicInstance | null) {
  const triggerRoot = triggerReference instanceof Element ? triggerReference : triggerReference?.$el

  triggerElement.value = triggerRoot instanceof HTMLElement ? triggerRoot : undefined
}

function resolveHoverTriggerListeners() {
  if (!props.showOnHover) return {}

  return {
    onPointermove: openPopoverOnHoverPointerMove,
    onPointerleave: cancelHoverOpenOnPointerLeave,
    onFocusin: openPopover,
    onFocusout: closePopoverWhenHoverTargetBlurs,
  }
}

function renderPopoverTrigger() {
  const triggerVNode = findFirstRenderedVNode(slots.default?.() ?? [])

  if (!triggerVNode) return createCommentVNode('')

  return cloneVNode(
    triggerVNode,
    {
      ...forwardedTriggerAttributes,
      'ref': captureTriggerElement,
      'aria-haspopup': 'dialog',
      'aria-expanded': isOpen.value,
      'aria-controls': isOpen.value ? popoverId : undefined,
      'data-state': isOpen.value ? 'open' : 'closed',
      'onClick': togglePopoverFromTrigger,
      ...resolveHoverTriggerListeners(),
    },
    true,
  )
}

onMounted(() => {
  watch(
    isOpen,
    (isNowOpen) => {
      if (!isNowOpen) {
        unregisterOpenPopover(popoverKey)
        return
      }

      registerOpenPopover(popoverKey)
      elementFocusedBeforeOpen = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    },
    { immediate: true },
  )

  watch(
    () => [props.showOnHover, findAnchorElement()] as const,
    ([isShownOnHover, anchorElement], _previousState, onCleanup) => {
      if (!isShownOnHover || !anchorElement) return

      anchorElement.addEventListener('pointermove', openPopoverOnHoverPointerMove)
      anchorElement.addEventListener('pointerleave', cancelHoverOpenOnPointerLeave)
      anchorElement.addEventListener('focusin', openPopover)
      anchorElement.addEventListener('focusout', closePopoverWhenHoverTargetBlurs)

      onCleanup(() => {
        anchorElement.removeEventListener('pointermove', openPopoverOnHoverPointerMove)
        anchorElement.removeEventListener('pointerleave', cancelHoverOpenOnPointerLeave)
        anchorElement.removeEventListener('focusin', openPopover)
        anchorElement.removeEventListener('focusout', closePopoverWhenHoverTargetBlurs)
      })
    },
    { immediate: true },
  )

  watch(
    [popoverPanel, isPositioned],
    ([panel, isPanelPositioned]) => {
      if (!panel || !isPanelPositioned || !props.autoFocus || props.showOnHover) return
      if (document.activeElement && panel.contains(document.activeElement)) return

      panel.focus({ preventScroll: true })
    },
    { flush: 'post' },
  )
})

onBeforeUnmount(() => {
  clearTimeout(hoverOpenTimer)
  clearTimeout(clickToCloseTimer)
  unregisterOpenPopover(popoverKey)
})

defineExpose({ close: closePopoverFromContent, shake: shakePopover })
</script>

<template>
  <component :is="renderPopoverTrigger()" />

  <Teleport to="body">
    <div
      v-if="isOpen"
      :id="popoverId"
      ref="popoverPanel"
      role="dialog"
      :aria-label="label"
      tabindex="-1"
      data-state="open"
      :style="panelStyles"
      :class="popoverSlots.base({ class: [ui?.base, props.class] })"
      @keydown="loopFocusFromPanelBackwards"
      @focusout="closePopoverWhenFocusLeaves"
    >
      <slot name="content" :close="closePopoverFromContent" :shake="shakePopover" />
    </div>
  </Teleport>
</template>
