import { tv, type VariantProps } from '../../shared/utils/tv'

const panelSizes = {
  sm: 'max-w-105',
  md: 'max-w-lg',
  lg: 'max-w-160',
  xl: 'max-w-3xl',
} as const

export const modalTheme = tv({
  slots: {
    layer: 'fixed inset-0 z-50',
    layerLeaving: 'transition-opacity duration-150 ease-in motion-reduce:transition-none',
    layerLeft: 'opacity-0',
    overlay:
      'absolute inset-0 transition-opacity duration-200 ease-out starting:opacity-0 motion-reduce:transition-none light:bg-black/30 dark:bg-black/50',
    panel:
      'absolute flex flex-col overflow-hidden text-start outline-none transition duration-200 ease-[cubic-bezier(0.19,1,0.22,1)] starting:scale-95 starting:opacity-0 motion-reduce:transition-none',
  },
  variants: {
    size: {
      sm: '',
      md: '',
      lg: '',
      xl: '',
    },
    fullscreen: {
      true: { panel: 'inset-0' },
      false: {
        panel:
          'top-1/2 left-1/2 max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] -translate-1/2 rounded-2xl border border-line shadow-lg',
      },
    },
    translucent: {
      true: {
        panel:
          'bg-linear-to-t backdrop-blur-[16px] light:from-stone-50/50 light:to-stone-50 dark:from-stone-600/25 dark:to-stone-600/49',
      },
      false: { panel: 'bg-widget' },
    },
    shaking: {
      true: { panel: 'shake' },
    },
  },
  compoundVariants: Object.entries(panelSizes).map(([size, panelWidth]) => ({
    size: size as keyof typeof panelSizes,
    fullscreen: false,
    class: { panel: panelWidth },
  })),
  defaultVariants: {
    size: 'md',
    fullscreen: false,
    translucent: false,
    shaking: false,
  },
})

export type ModalThemeVariants = VariantProps<typeof modalTheme>

export type ModalSlotName = keyof ReturnType<typeof modalTheme>
