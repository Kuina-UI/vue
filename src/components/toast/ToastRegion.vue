<script lang="ts">
import type { ToastStackThemeVariants } from './toast.theme'
import type { ToastCountdownEdge } from './useToast'

export interface ToasterOptions {
  side?: NonNullable<ToastStackThemeVariants['side']>
  align?: NonNullable<ToastStackThemeVariants['align']>
  maxVisible?: number
  duration?: number
  expanded?: boolean
  countdown?: boolean | ToastCountdownEdge
  shortcut?: string | null
  label?: string
}
</script>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeMount,
  onBeforeUnmount,
  onMounted,
  shallowReactive,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import { useShortcuts } from '../../shared/composables/useShortcuts'
import { useKuinaLabel } from '../../shared/composables/useKuinaLabel'
import { interactiveAboveModalsAttribute } from '../../shared/composables/useModalLayer'
import { isApplePlatform } from '../../shared/utils/isApplePlatform'
import { toastStackTheme } from './toast.theme'
import ToastItem, { type ToastGeometry } from './ToastItem.vue'
import { type ShownToast, type ToastDismissReason, type ToastOptions, useToastQueue } from './useToast'

const props = withDefaults(defineProps<ToasterOptions>(), {
  side: 'bottom',
  align: 'end',
  maxVisible: 3,
  duration: 5000,
  countdown: false,
  shortcut: 'f6',
})

const resolvedLabel = useKuinaLabel('toast.region', () => props.label)

const toastStackGap = 12

const ariaKeyNames: Record<string, string> = {
  ctrl: 'Control',
  meta: 'Meta',
  alt: 'Alt',
  shift: 'Shift',
  escape: 'Escape',
}

const {
  shownToasts,
  pendingToastAnnouncements,
  dismissShownToast,
  removeToast,
  registerToastRegion,
  unregisterToastRegion,
} = useToastQueue()

const regionElement = useTemplateRef<HTMLElement>('regionElement')
const toastHeights = shallowReactive(new Map<number, number>())
const lastToastGeometries = new Map<number, ToastGeometry>()
const isPointerInside = shallowRef(false)
const hasFocusInside = shallowRef(false)
const hasKeyboardFocusInside = shallowRef(false)
const isPageHidden = shallowRef(false)
const isWindowInactive = shallowRef(false)
let elementFocusedBeforeToasts: HTMLElement | undefined

const visibleToasts = computed(() =>
  shownToasts
    .filter((shownToast) => !shownToast.isLeaving)
    .sort((newerToast, olderToast) => olderToast.renderKey - newerToast.renderKey)
    .slice(0, props.maxVisible),
)

const isExpanded = computed(() => props.expanded || isPointerInside.value || hasKeyboardFocusInside.value)

const isPaused = computed(
  () => isPointerInside.value || hasFocusInside.value || isPageHidden.value || isWindowInactive.value,
)

const frontToastHeight = computed(() => {
  const frontToast = visibleToasts.value[0]

  return frontToast ? toastHeights.get(frontToast.renderKey) : undefined
})

const visibleToastGeometries = computed(() => {
  const toastGeometries = new Map<number, ToastGeometry>()
  let stackOffset = 0

  visibleToasts.value.forEach((visibleToast, stackIndex) => {
    toastGeometries.set(visibleToast.renderKey, {
      placement: stackIndex === 0 ? 'front' : isExpanded.value ? 'spread' : 'stacked',
      stackIndex,
      stackOffset,
      stackLayer: visibleToasts.value.length - stackIndex,
    })
    stackOffset += (toastHeights.get(visibleToast.renderKey) ?? 0) + toastStackGap
  })

  return toastGeometries
})

const stackHeight = computed(() => {
  if (!isExpanded.value) return frontToastHeight.value ?? 0

  return visibleToasts.value.reduce(
    (expandedHeight, visibleToast, stackIndex) =>
      expandedHeight + (toastHeights.get(visibleToast.renderKey) ?? 0) + (stackIndex > 0 ? toastStackGap : 0),
    0,
  )
})

const renderedToasts = computed(() =>
  shownToasts
    .filter(
      (shownToast) =>
        visibleToastGeometries.value.has(shownToast.renderKey) ||
        (shownToast.isLeaving && lastToastGeometries.has(shownToast.renderKey)),
    )
    .sort((newerToast, olderToast) => olderToast.renderKey - newerToast.renderKey),
)

const politeAnnouncements = computed(() =>
  pendingToastAnnouncements.filter((toastAnnouncement) => toastAnnouncement.priority === 'polite'),
)

const assertiveAnnouncements = computed(() =>
  pendingToastAnnouncements.filter((toastAnnouncement) => toastAnnouncement.priority === 'assertive'),
)

const swipeEdge = computed(() => (props.align === 'center' ? props.side : props.align))

const regionKeyShortcut = computed(() =>
  props.shortcut
    ?.split('+')
    .map((keyName) => {
      if (keyName === 'mod') return isApplePlatform() ? 'Meta' : 'Control'

      return ariaKeyNames[keyName] ?? keyName.charAt(0).toUpperCase() + keyName.slice(1)
    })
    .join('+'),
)

const stackSlots = computed(() => toastStackTheme({ side: props.side, align: props.align }))

function resolveToastGeometry(shownToast: ShownToast) {
  return visibleToastGeometries.value.get(shownToast.renderKey) ?? lastToastGeometries.get(shownToast.renderKey)!
}

function resolveToastDuration(toastOptions: ToastOptions) {
  return toastOptions.loading ? Number.POSITIVE_INFINITY : (toastOptions.duration ?? props.duration)
}

function resolveCountdownEdge(toastOptions: ToastOptions) {
  const countdownSetting = toastOptions.countdown ?? props.countdown

  return countdownSetting === true ? 'bottom' : countdownSetting || undefined
}

function findToastElement(shownToast: ShownToast) {
  return regionElement.value?.querySelector<HTMLElement>(`[data-toast-key="${shownToast.renderKey}"]`) ?? undefined
}

function findFocusableToastElements() {
  return [...(regionElement.value?.querySelectorAll<HTMLElement>('li[data-toast-key]:not([data-leaving])') ?? [])]
}

function restoreFocusBeforeToasts() {
  const restoredElement = elementFocusedBeforeToasts

  elementFocusedBeforeToasts = undefined

  if (restoredElement?.isConnected) {
    restoredElement.focus({ preventScroll: true })
    return
  }

  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

function toggleFocusOnToasts() {
  const toastRegion = regionElement.value

  if (!toastRegion) return

  if (toastRegion.contains(document.activeElement)) {
    restoreFocusBeforeToasts()
    return
  }

  elementFocusedBeforeToasts = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
  findFocusableToastElements()[0]?.focus({ preventScroll: true })
}

async function dismissRenderedToast(shownToast: ShownToast, dismissReason: ToastDismissReason) {
  const dismissedToastElement = findToastElement(shownToast)
  const hadFocus = Boolean(dismissedToastElement?.contains(document.activeElement))
  const focusableToastElements = findFocusableToastElements()
  const dismissedToastPosition = dismissedToastElement ? focusableToastElements.indexOf(dismissedToastElement) : -1

  dismissShownToast(shownToast, dismissReason)

  if (!hadFocus) return

  await nextTick()

  const remainingToastElements = findFocusableToastElements()
  const nextFocusedToast =
    remainingToastElements[Math.min(dismissedToastPosition, remainingToastElements.length - 1)] ?? undefined

  if (nextFocusedToast) nextFocusedToast.focus({ preventScroll: true })
  else restoreFocusBeforeToasts()
}

function forgetToast(shownToast: ShownToast) {
  toastHeights.delete(shownToast.renderKey)
  lastToastGeometries.delete(shownToast.renderKey)
  removeToast(shownToast)
}

function trackFocusEntering(focusEvent: FocusEvent) {
  const previouslyFocusedElement = focusEvent.relatedTarget

  if (
    !hasFocusInside.value &&
    !elementFocusedBeforeToasts &&
    previouslyFocusedElement instanceof HTMLElement &&
    !regionElement.value?.contains(previouslyFocusedElement)
  ) {
    elementFocusedBeforeToasts = previouslyFocusedElement
  }

  hasFocusInside.value = true
  hasKeyboardFocusInside.value = focusEvent.target instanceof Element && focusEvent.target.matches(':focus-visible')
}

function trackFocusLeaving(focusEvent: FocusEvent) {
  const nextFocusedElement = focusEvent.relatedTarget

  if (nextFocusedElement instanceof Node && regionElement.value?.contains(nextFocusedElement)) return

  hasFocusInside.value = false
  hasKeyboardFocusInside.value = false
}

function trackPageVisibility() {
  isPageHidden.value = document.visibilityState === 'hidden'
}

function markWindowInactive() {
  isWindowInactive.value = true
}

function markWindowActive() {
  isWindowInactive.value = false
}

watch(
  visibleToastGeometries,
  (toastGeometries) => {
    toastGeometries.forEach((toastGeometry, renderKey) => lastToastGeometries.set(renderKey, toastGeometry))
  },
  { immediate: true, flush: 'sync' },
)

watch(
  () => shownToasts.filter((shownToast) => shownToast.isLeaving && !lastToastGeometries.has(shownToast.renderKey)),
  (neverShownToasts) => neverShownToasts.forEach(forgetToast),
)

watch(
  () => renderedToasts.value.length === 0,
  (hasNoToast) => {
    if (!hasNoToast) return

    isPointerInside.value = false
    hasFocusInside.value = false
    hasKeyboardFocusInside.value = false
  },
)

useShortcuts(
  () => (props.shortcut ? { [props.shortcut]: { handler: toggleFocusOnToasts, allowInEditable: true } } : {}),
  { enabled: () => visibleToasts.value.length > 0 },
)

onBeforeMount(registerToastRegion)

onMounted(() => {
  trackPageVisibility()
  document.addEventListener('visibilitychange', trackPageVisibility)
  window.addEventListener('blur', markWindowInactive)
  window.addEventListener('focus', markWindowActive)
})

onBeforeUnmount(() => {
  unregisterToastRegion()
  document.removeEventListener('visibilitychange', trackPageVisibility)
  window.removeEventListener('blur', markWindowInactive)
  window.removeEventListener('focus', markWindowActive)
})
</script>

<template>
  <Teleport to="body">
    <div class="sr-only">
      <div aria-live="polite" aria-relevant="additions">
        <p v-for="toastAnnouncement in politeAnnouncements" :key="toastAnnouncement.announcementKey">
          {{ toastAnnouncement.text }}
        </p>
      </div>
      <div aria-live="assertive" aria-relevant="additions">
        <p v-for="toastAnnouncement in assertiveAnnouncements" :key="toastAnnouncement.announcementKey">
          {{ toastAnnouncement.text }}
        </p>
      </div>
    </div>

    <section
      v-if="renderedToasts.length > 0"
      ref="regionElement"
      :[interactiveAboveModalsAttribute]="''"
      :aria-label="resolvedLabel"
      :aria-keyshortcuts="regionKeyShortcut"
      :class="stackSlots.region()"
      @pointerenter="isPointerInside = true"
      @pointerleave="isPointerInside = false"
      @focusin="trackFocusEntering"
      @focusout="trackFocusLeaving"
    >
      <ol :style="{ height: `${stackHeight}px` }" :class="stackSlots.list()">
        <ToastItem
          v-for="renderedToast in renderedToasts"
          :key="renderedToast.renderKey"
          :shown-toast="renderedToast"
          :geometry="resolveToastGeometry(renderedToast)"
          :side="side"
          :swipe-edge="swipeEdge"
          :front-toast-height="frontToastHeight"
          :duration="resolveToastDuration(renderedToast.options)"
          :countdown-edge="resolveCountdownEdge(renderedToast.options)"
          :paused="isPaused"
          @measure="(toastHeight: number) => toastHeights.set(renderedToast.renderKey, toastHeight)"
          @dismiss="(dismissReason: ToastDismissReason) => dismissRenderedToast(renderedToast, dismissReason)"
          @left="forgetToast(renderedToast)"
        />
      </ol>
    </section>
  </Teleport>
</template>
