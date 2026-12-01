import { tv, type VariantProps } from '../../shared/utils/tv'

const toastAccentColors = {
  primary: '',
  success: 'light:text-green-700 dark:text-green-400',
  warning: 'light:text-orange-700 dark:text-orange-400',
  caution: 'light:text-yellow-700 dark:text-yellow-400',
  danger: 'light:text-red-600 dark:text-red-400',
  info: 'light:text-blue-600 dark:text-blue-300',
  discovery: 'light:text-purple-600 dark:text-purple-300',
}

type ToastColorName = keyof typeof toastAccentColors

const toastColorVariants = Object.fromEntries(
  Object.entries(toastAccentColors).map(([colorName, accentClasses]) => [
    colorName,
    { icon: accentClasses, countdown: accentClasses || 'text-muted' },
  ]),
) as Record<ToastColorName, { icon: string; countdown: string }>

export const toastTheme = tv({
  slots: {
    root: 'overflow-hidden rounded-xl border border-line bg-widget text-sm leading-5 shadow-lg outline-primary focus-visible:outline-2 focus-visible:outline-offset-2',
    body: 'flex gap-3 p-4',
    icon: 'size-5 shrink-0',
    loadingIcon: 'flex size-5 shrink-0 items-center justify-center',
    loadingIndicator: 'text-base',
    avatar: '',
    content: 'min-w-0 flex-1',
    header: 'flex items-baseline gap-2',
    title: 'min-w-0 font-semibold text-pretty',
    timestamp: 'shrink-0 text-xs text-muted',
    description: 'text-pretty',
    progress: 'mt-3 flex items-center gap-3',
    progressTrack: 'h-1.5 flex-1 overflow-hidden rounded-full bg-primary/15',
    progressIndicator: 'h-full rounded-full bg-primary transition-[width] duration-300',
    progressValue: 'shrink-0 text-xs text-muted tabular-nums',
    actions: 'flex shrink-0 gap-2',
    closeButton: '-my-0.5 -me-1 shrink-0',
    countdown: 'absolute inset-x-0 h-0.5 toast-countdown bg-current',
  },
  variants: {
    color: toastColorVariants,
    actionsPlacement: {
      end: '',
      bottom: { actions: 'mt-3 flex-wrap' },
    },
    hasEndActions: {
      true: { body: 'items-center' },
      false: { body: 'items-start' },
    },
    hasTitle: {
      true: { description: 'mt-0.5 text-muted' },
    },
    countdownEdge: {
      top: { countdown: 'top-0' },
      bottom: { countdown: 'bottom-0' },
    },
    paused: {
      true: { countdown: '[animation-play-state:paused]' },
    },
  },
  defaultVariants: {
    color: 'primary',
    actionsPlacement: 'end',
    hasEndActions: false,
    countdownEdge: 'bottom',
    paused: false,
  },
})

export type ToastThemeVariants = VariantProps<typeof toastTheme>

export type ToastSlotName = keyof ReturnType<typeof toastTheme>

export const toastStackTheme = tv({
  slots: {
    region: 'fixed inset-x-4 z-70 sm:w-90',
    list: 'relative transition-[height] duration-400 ease-out motion-reduce:transition-none',
    item: 'absolute inset-x-0 h-(--toast-height) transition-[translate,scale,opacity,height] duration-400 ease-[cubic-bezier(0.21,1.02,0.73,1)] motion-reduce:transition-opacity',
    itemContent: 'transition-opacity duration-400',
  },
  variants: {
    side: {
      bottom: { region: 'bottom-4', item: 'bottom-0' },
      top: { region: 'top-4', item: 'top-0' },
    },
    align: {
      start: { region: 'sm:me-auto' },
      center: { region: 'sm:mx-auto' },
      end: { region: 'sm:ms-auto' },
    },
    placement: {
      front: '',
      stacked: {
        item: 'h-(--toast-front-height) scale-[calc(1_-_var(--toast-index)*0.05)]',
        itemContent: 'opacity-0',
      },
      spread: '',
    },
    phase: {
      entering: { item: 'opacity-0' },
      shown: '',
      leaving: { item: 'pointer-events-none opacity-0' },
    },
  },
  compoundVariants: [
    { side: 'bottom', placement: 'stacked', class: { item: '-translate-y-[calc(var(--toast-index)*0.875rem)]' } },
    { side: 'top', placement: 'stacked', class: { item: 'translate-y-[calc(var(--toast-index)*0.875rem)]' } },
    { side: 'bottom', placement: 'spread', class: { item: '-translate-y-(--toast-offset)' } },
    { side: 'top', placement: 'spread', class: { item: 'translate-y-(--toast-offset)' } },
    { side: 'bottom', placement: 'front', phase: 'entering', class: { item: 'translate-y-full' } },
    { side: 'top', placement: 'front', phase: 'entering', class: { item: '-translate-y-full' } },
  ],
  defaultVariants: {
    side: 'bottom',
    align: 'end',
    placement: 'front',
    phase: 'shown',
  },
})

export type ToastStackThemeVariants = VariantProps<typeof toastStackTheme>
