<script lang="ts">
import type { SwipeEdge } from '../../shared/utils/swipeToDismiss'
import type { ToastStackThemeVariants } from './toast.theme'
import type { ShownToast, ToastCountdownEdge, ToastDismissReason } from './useToast'

export interface ToastGeometry {
  placement: NonNullable<ToastStackThemeVariants['placement']>
  stackIndex: number
  stackOffset: number
  stackLayer: number
}

export interface ToastItemProps {
  shownToast: ShownToast
  geometry: ToastGeometry
  side: NonNullable<ToastStackThemeVariants['side']>
  swipeEdge: SwipeEdge
  frontToastHeight?: number
  duration: number
  countdownEdge?: ToastCountdownEdge
  paused: boolean
}
</script>

<script setup lang="ts">
import { CircleCheck, Info, TriangleAlert, X } from '@lucide/vue'
import { type Component, computed, onBeforeUnmount, onMounted, shallowRef, useId, useTemplateRef, watch } from 'vue'
import { KAvatar } from '../../elements/avatar'
import { type ButtonProps, KButton } from '../../elements/button'
import { KLoadingIndicator } from '../../elements/loading-indicator'
import { useKuinaLabel } from '../../shared/composables/useKuinaLabel'
import { useSwipeToDismiss } from '../../shared/composables/useSwipeToDismiss'
import { createShortcutHandler } from '../../shared/utils/createShortcutHandler'
import { toastStackTheme, toastTheme } from './toast.theme'
import type { ToastColor } from './useToast'

const props = defineProps<ToastItemProps>()

const emit = defineEmits<{
  measure: [toastHeight: number]
  dismiss: [dismissReason: ToastDismissReason]
  left: []
}>()

const toastDefaultIcons: Partial<Record<ToastColor, Component>> = {
  success: CircleCheck,
  warning: TriangleAlert,
  caution: TriangleAlert,
  danger: TriangleAlert,
  info: Info,
  discovery: Info,
}

const leaveFallbackDelay = 600

const toastId = useId()
const titleId = `${toastId}-title`
const descriptionId = `${toastId}-description`
const toastElement = useTemplateRef<HTMLElement>('toastElement')
const bodyElement = useTemplateRef<HTMLElement>('bodyElement')
const toastHeight = shallowRef<number>()
const hasEntered = shallowRef(false)
const pendingActionIndex = shallowRef<number>()

const toastOptions = computed(() => props.shownToast.options)

const toastIcon = computed(() =>
  toastOptions.value.showIcon === false
    ? undefined
    : (toastOptions.value.icon ?? toastDefaultIcons[toastOptions.value.color ?? 'primary']),
)

const isDismissible = computed(() => toastOptions.value.dismissible !== false)

const showsCloseButton = computed(() => isDismissible.value && toastOptions.value.close !== false)

const progressLabel = useKuinaLabel('toast.progress')
const resolvedCloseLabel = useKuinaLabel('toast.close', () => toastOptions.value.closeLabel)

const closeButtonProps = computed(() => (typeof toastOptions.value.close === 'object' ? toastOptions.value.close : {}))

const actionButtons = computed(() =>
  (toastOptions.value.actions ?? []).map(({ onClick: _onClick, dismiss: _dismiss, ...buttonProps }): ButtonProps => ({
    size: 'sm',
    variant: 'soft',
    color: 'gray',
    ...buttonProps,
  })),
)

const hasEndActions = computed(
  () => actionButtons.value.length > 0 && (toastOptions.value.actionsPlacement ?? 'end') === 'end',
)

const hasBottomActions = computed(
  () => actionButtons.value.length > 0 && toastOptions.value.actionsPlacement === 'bottom',
)

const showsCountdown = computed(
  () => Boolean(props.countdownEdge) && Number.isFinite(props.duration) && !toastOptions.value.loading,
)

const toastPhase = computed(() => {
  if (props.shownToast.isLeaving) return 'leaving'

  return hasEntered.value ? 'shown' : 'entering'
})

const toastSlots = computed(() =>
  toastTheme({
    color: toastOptions.value.color,
    actionsPlacement: toastOptions.value.actionsPlacement,
    hasEndActions: hasEndActions.value,
    hasTitle: Boolean(toastOptions.value.title),
    countdownEdge: props.countdownEdge,
    paused: props.paused,
  }),
)

const stackSlots = computed(() =>
  toastStackTheme({ side: props.side, placement: props.geometry.placement, phase: toastPhase.value }),
)

const toastGeometryStyle = computed(() => ({
  '--toast-index': props.geometry.stackIndex,
  '--toast-offset': `${props.geometry.stackOffset}px`,
  '--toast-height': toastHeight.value === undefined ? undefined : `${toastHeight.value}px`,
  '--toast-front-height': props.frontToastHeight === undefined ? undefined : `${props.frontToastHeight}px`,
  'zIndex': props.geometry.stackLayer,
}))

let remainingDuration = props.duration
let countdownStartedAt = 0
let dismissTimeout: ReturnType<typeof setTimeout> | undefined
let leaveFallbackTimeout: ReturnType<typeof setTimeout> | undefined
let toastResizeObserver: ResizeObserver | undefined

function startDismissTimer() {
  if (props.paused || props.shownToast.isLeaving || dismissTimeout !== undefined) return
  if (!Number.isFinite(remainingDuration)) return

  countdownStartedAt = performance.now()
  dismissTimeout = setTimeout(() => emit('dismiss', 'timeout'), Math.max(0, remainingDuration))
}

function pauseDismissTimer() {
  if (dismissTimeout === undefined) return

  clearTimeout(dismissTimeout)
  dismissTimeout = undefined
  remainingDuration -= performance.now() - countdownStartedAt
}

function restartDismissTimer() {
  pauseDismissTimer()
  remainingDuration = props.duration
  startDismissTimer()
}

function measureToastHeight() {
  const toastRoot = toastElement.value
  const toastBody = bodyElement.value

  if (!toastRoot || !toastBody) return

  const measuredHeight = toastBody.offsetHeight + toastRoot.offsetHeight - toastRoot.clientHeight

  if (measuredHeight === toastHeight.value) return

  toastHeight.value = measuredHeight
  emit('measure', measuredHeight)
}

function finishLeaving() {
  clearTimeout(leaveFallbackTimeout)
  leaveFallbackTimeout = undefined
  emit('left')
}

function finishLeavingAfterFade(transitionEvent: TransitionEvent) {
  if (props.shownToast.isLeaving && transitionEvent.propertyName === 'opacity') finishLeaving()
}

const { startSwipe } = useSwipeToDismiss({
  panelElement: toastElement,
  swipeEdge: () => props.swipeEdge,
  isEnabled: () => isDismissible.value && !props.shownToast.isLeaving,
  onDismiss: () => emit('dismiss', 'swipe'),
})

const dismissToastFromKeys = createShortcutHandler({
  escape: {
    handler: () => {
      if (isDismissible.value) emit('dismiss', 'escape')
    },
    allowInEditable: true,
  },
})

function handleToastKeydown(keyboardEvent: KeyboardEvent) {
  if (!keyboardEvent.defaultPrevented) dismissToastFromKeys(keyboardEvent)
}

async function runToastAction(actionIndex: number, clickEvent: MouseEvent) {
  const toastAction = toastOptions.value.actions?.[actionIndex]

  if (!toastAction || pendingActionIndex.value !== undefined) return

  const actionOutcome = toastAction.onClick?.(clickEvent)

  if (actionOutcome instanceof Promise) {
    pendingActionIndex.value = actionIndex

    try {
      await actionOutcome
    } finally {
      pendingActionIndex.value = undefined
    }
  }

  if (toastAction.dismiss !== false) emit('dismiss', 'action')
}

watch(
  () => props.paused,
  (isNowPaused) => (isNowPaused ? pauseDismissTimer() : startDismissTimer()),
)

watch([() => props.shownToast.timerRunId, () => props.duration], restartDismissTimer)

watch(
  () => props.shownToast.isLeaving,
  (isNowLeaving) => {
    if (!isNowLeaving) return

    pauseDismissTimer()
    leaveFallbackTimeout = setTimeout(finishLeaving, leaveFallbackDelay)
  },
)

onMounted(() => {
  measureToastHeight()
  void toastElement.value?.offsetHeight
  hasEntered.value = true
  startDismissTimer()

  if (typeof ResizeObserver === 'undefined' || !bodyElement.value) return

  toastResizeObserver = new ResizeObserver(measureToastHeight)
  toastResizeObserver.observe(bodyElement.value)
})

onBeforeUnmount(() => {
  clearTimeout(dismissTimeout)
  clearTimeout(leaveFallbackTimeout)
  toastResizeObserver?.disconnect()
})
</script>

<template>
  <li
    ref="toastElement"
    tabindex="0"
    :data-toast-key="shownToast.renderKey"
    :data-leaving="shownToast.isLeaving || undefined"
    :aria-labelledby="toastOptions.title ? titleId : undefined"
    :aria-describedby="toastOptions.description ? descriptionId : undefined"
    :style="toastGeometryStyle"
    :class="toastSlots.root({ class: [stackSlots.item(), toastOptions.ui?.root, toastOptions.class] })"
    @pointerdown="startSwipe"
    @keydown="handleToastKeydown"
    @transitionend.self="finishLeavingAfterFade"
  >
    <div ref="bodyElement" :class="toastSlots.body({ class: [stackSlots.itemContent(), toastOptions.ui?.body] })">
      <div v-if="toastOptions.loading" :class="toastSlots.loadingIcon({ class: toastOptions.ui?.loadingIcon })">
        <KLoadingIndicator :class="toastSlots.loadingIndicator({ class: toastOptions.ui?.loadingIndicator })" />
      </div>
      <KAvatar
        v-else-if="toastOptions.avatar"
        v-bind="toastOptions.avatar"
        :class="toastSlots.avatar({ class: toastOptions.ui?.avatar })"
      />
      <component :is="toastIcon" v-else-if="toastIcon" :class="toastSlots.icon({ class: toastOptions.ui?.icon })" />

      <div :class="toastSlots.content({ class: toastOptions.ui?.content })">
        <div
          v-if="toastOptions.title || toastOptions.timestamp"
          :class="toastSlots.header({ class: toastOptions.ui?.header })"
        >
          <div :id="titleId" :class="toastSlots.title({ class: toastOptions.ui?.title })">{{ toastOptions.title }}</div>
          <div v-if="toastOptions.timestamp" :class="toastSlots.timestamp({ class: toastOptions.ui?.timestamp })">
            {{ toastOptions.timestamp }}
          </div>
        </div>
        <div
          v-if="toastOptions.description"
          :id="descriptionId"
          :class="toastSlots.description({ class: toastOptions.ui?.description })"
        >
          {{ toastOptions.description }}
        </div>
        <div
          v-if="toastOptions.progress !== undefined"
          :class="toastSlots.progress({ class: toastOptions.ui?.progress })"
        >
          <div
            role="progressbar"
            :aria-label="toastOptions.title || progressLabel"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="toastOptions.progress"
            :class="toastSlots.progressTrack({ class: toastOptions.ui?.progressTrack })"
          >
            <div
              :style="{ width: `${toastOptions.progress}%` }"
              :class="toastSlots.progressIndicator({ class: toastOptions.ui?.progressIndicator })"
            />
          </div>
          <div :class="toastSlots.progressValue({ class: toastOptions.ui?.progressValue })">
            {{ toastOptions.progress }}%
          </div>
        </div>
        <div v-if="hasBottomActions" :class="toastSlots.actions({ class: toastOptions.ui?.actions })">
          <KButton
            v-for="(actionButton, actionIndex) in actionButtons"
            :key="actionIndex"
            v-bind="actionButton"
            :loading="pendingActionIndex === actionIndex || actionButton.loading"
            @click="runToastAction(actionIndex, $event)"
          />
        </div>
      </div>

      <div v-if="hasEndActions" :class="toastSlots.actions({ class: toastOptions.ui?.actions })">
        <KButton
          v-for="(actionButton, actionIndex) in actionButtons"
          :key="actionIndex"
          v-bind="actionButton"
          :loading="pendingActionIndex === actionIndex || actionButton.loading"
          @click="runToastAction(actionIndex, $event)"
        />
      </div>

      <KButton
        v-if="showsCloseButton"
        :label="resolvedCloseLabel"
        :leading-icon="X"
        variant="ghost"
        color="gray"
        size="2xs"
        square
        :pill="false"
        v-bind="closeButtonProps"
        :class="toastSlots.closeButton({ class: toastOptions.ui?.closeButton })"
        @click="emit('dismiss', 'close')"
      />
    </div>

    <div
      v-if="showsCountdown"
      :key="shownToast.timerRunId"
      aria-hidden="true"
      :style="{ '--toast-duration': `${duration}ms` }"
      :class="toastSlots.countdown({ class: [stackSlots.itemContent(), toastOptions.ui?.countdown] })"
    />
  </li>
</template>
