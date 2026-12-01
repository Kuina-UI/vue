import { type Component, shallowReactive } from 'vue'
import type { AvatarProps } from '../../elements/avatar'
import type { ButtonProps } from '../../elements/button'
import type { ClassNameValue } from '../../shared/utils/tv'
import { warnInDevelopment } from '../../shared/utils/warnInDevelopment'
import type { ToastSlotName, ToastThemeVariants } from './toast.theme'

export type ToastId = string | number

export type ToastColor = NonNullable<ToastThemeVariants['color']>

export type ToastCountdownEdge = 'top' | 'bottom'

export type ToastDismissReason = 'timeout' | 'close' | 'swipe' | 'escape' | 'action' | 'code'

export interface ToastAction extends ButtonProps {
  onClick?: (clickEvent: MouseEvent) => unknown
  dismiss?: boolean
}

export interface ToastOptions {
  id?: ToastId
  title?: string
  description?: string
  color?: ToastColor
  icon?: Component
  showIcon?: boolean
  avatar?: AvatarProps
  timestamp?: string
  loading?: boolean
  progress?: number
  countdown?: boolean | ToastCountdownEdge
  duration?: number
  actions?: ToastAction[]
  actionsPlacement?: 'end' | 'bottom'
  close?: boolean | ButtonProps
  closeLabel?: string
  dismissible?: boolean
  priority?: 'polite' | 'assertive'
  onDismiss?: (dismissReason: ToastDismissReason) => void
  ui?: Partial<Record<ToastSlotName, ClassNameValue>>
  class?: ClassNameValue
}

export type ToastPromiseMessage<SettledValue> =
  string | ToastOptions | ((settledValue: SettledValue) => string | ToastOptions)

export interface ToastPromiseMessages<PromiseResult> {
  loading: string | ToastOptions
  success: ToastPromiseMessage<PromiseResult>
  error: ToastPromiseMessage<unknown>
}

export interface ShownToast {
  id: ToastId
  renderKey: number
  options: ToastOptions
  isLeaving: boolean
  timerRunId: number
}

export interface ToastAnnouncement {
  announcementKey: number
  text: string
  priority: 'polite' | 'assertive'
}

const announcementLifetime = 5000
const shownToasts = shallowReactive<ShownToast[]>([])
const pendingToastAnnouncements = shallowReactive<ToastAnnouncement[]>([])
let nextRenderKey = 0
let nextAnnouncementKey = 0
let mountedToastRegionCount = 0

function findActiveToast(toastId: ToastId) {
  return shownToasts.find((shownToast) => shownToast.id === toastId && !shownToast.isLeaving)
}

function announceToast(toastOptions: ToastOptions) {
  const announcementText = [toastOptions.title, toastOptions.description].filter(Boolean).join('. ')

  if (!announcementText) return

  const toastAnnouncement: ToastAnnouncement = {
    announcementKey: nextAnnouncementKey++,
    text: announcementText,
    priority: toastOptions.priority ?? (toastOptions.color === 'danger' ? 'assertive' : 'polite'),
  }

  pendingToastAnnouncements.push(toastAnnouncement)
  setTimeout(() => {
    const announcementIndex = pendingToastAnnouncements.indexOf(toastAnnouncement)

    if (announcementIndex >= 0) pendingToastAnnouncements.splice(announcementIndex, 1)
  }, announcementLifetime)
}

function updateToast(toastId: ToastId, toastOptions: ToastOptions) {
  const activeToast = findActiveToast(toastId)

  if (!activeToast) return false

  activeToast.options = { ...activeToast.options, ...toastOptions, id: toastId }
  activeToast.timerRunId++
  announceToast(activeToast.options)

  return true
}

function showToast(toastOptions: ToastOptions): ToastId {
  if (toastOptions.id !== undefined && updateToast(toastOptions.id, toastOptions)) return toastOptions.id

  if (mountedToastRegionCount === 0) {
    warnInDevelopment('useToast shows its toasts in <KOverlayHost />: add it once at the root of your app.')
  }

  const renderKey = nextRenderKey++
  const toastId = toastOptions.id ?? `kuina-toast-${renderKey}`

  shownToasts.push(
    shallowReactive<ShownToast>({
      id: toastId,
      renderKey,
      options: { ...toastOptions, id: toastId },
      isLeaving: false,
      timerRunId: 0,
    }),
  )
  announceToast(toastOptions)

  return toastId
}

function dismissShownToast(shownToast: ShownToast, dismissReason: ToastDismissReason) {
  if (shownToast.isLeaving) return

  shownToast.isLeaving = true
  shownToast.options.onDismiss?.(dismissReason)

  if (mountedToastRegionCount === 0) removeToast(shownToast)
}

function dismissToast(toastId?: ToastId) {
  const dismissedToasts =
    toastId === undefined ? [...shownToasts] : shownToasts.filter((shownToast) => shownToast.id === toastId)

  dismissedToasts.forEach((dismissedToast) => dismissShownToast(dismissedToast, 'code'))
}

function removeToast(shownToast: ShownToast) {
  const toastIndex = shownToasts.indexOf(shownToast)

  if (toastIndex >= 0) shownToasts.splice(toastIndex, 1)
}

function resolveToastOptions(titleOrOptions: string | ToastOptions, toastOptions: ToastOptions = {}): ToastOptions {
  return typeof titleOrOptions === 'string' ? { ...toastOptions, title: titleOrOptions } : titleOrOptions
}

function resolvePromiseMessage<SettledValue>(
  promiseMessage: ToastPromiseMessage<SettledValue>,
  settledValue: SettledValue,
): ToastOptions {
  const resolvedMessage = typeof promiseMessage === 'function' ? promiseMessage(settledValue) : promiseMessage

  return typeof resolvedMessage === 'string' ? { title: resolvedMessage } : resolvedMessage
}

function showColoredToast(color: ToastColor) {
  return (titleOrOptions: string | ToastOptions, toastOptions?: ToastOptions) =>
    showToast({ ...resolveToastOptions(titleOrOptions, toastOptions), color })
}

function showLoadingToast(titleOrOptions: string | ToastOptions, toastOptions?: ToastOptions) {
  return showToast({ ...resolveToastOptions(titleOrOptions, toastOptions), loading: true })
}

function showPromiseToast<PromiseResult>(
  watchedPromise: Promise<PromiseResult> | (() => Promise<PromiseResult>),
  promiseMessages: ToastPromiseMessages<PromiseResult>,
) {
  const toastId = showLoadingToast(promiseMessages.loading)
  const settledPromise = typeof watchedPromise === 'function' ? watchedPromise() : watchedPromise

  settledPromise.then(
    (promiseResult) =>
      updateToast(toastId, {
        color: 'success',
        ...resolvePromiseMessage(promiseMessages.success, promiseResult),
        loading: false,
      }),
    (promiseError: unknown) =>
      updateToast(toastId, {
        color: 'danger',
        ...resolvePromiseMessage(promiseMessages.error, promiseError),
        loading: false,
      }),
  )

  return toastId
}

const toast = Object.assign(
  (titleOrOptions: string | ToastOptions, toastOptions?: ToastOptions) =>
    showToast(resolveToastOptions(titleOrOptions, toastOptions)),
  {
    success: showColoredToast('success'),
    warning: showColoredToast('warning'),
    caution: showColoredToast('caution'),
    danger: showColoredToast('danger'),
    info: showColoredToast('info'),
    discovery: showColoredToast('discovery'),
    loading: showLoadingToast,
    promise: showPromiseToast,
    update: updateToast,
    dismiss: dismissToast,
  },
)

export type ToastFunction = typeof toast

/** Give the toast region the toasts to show, the announcements to read, and what it needs to dismiss and remove them. */
export function useToastQueue() {
  return {
    shownToasts,
    pendingToastAnnouncements,
    dismissShownToast,
    removeToast,
    registerToastRegion: () => mountedToastRegionCount++,
    unregisterToastRegion: () => mountedToastRegionCount--,
  }
}

/** Show short messages above the page, from anywhere in your code. */
export function useToast(): ToastFunction {
  return toast
}
