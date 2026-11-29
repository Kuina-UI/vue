import { tv, type VariantProps } from '../../shared/utils/tv'
import { dialogTheme } from './dialog.theme'

const panelSizes = {
  sm: 'max-w-105',
  md: 'max-w-lg',
  lg: 'max-w-160',
  xl: 'max-w-3xl',
} as const

export const modalTheme = tv({
  extend: dialogTheme,
  slots: {
    panelHidden: 'scale-95 opacity-0',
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
  },
  compoundVariants: Object.entries(panelSizes).map(([size, panelWidth]) => ({
    size: size as keyof typeof panelSizes,
    fullscreen: false,
    class: { panel: panelWidth },
  })),
  defaultVariants: {
    size: 'md',
    fullscreen: false,
  },
})

export type ModalThemeVariants = VariantProps<typeof modalTheme>

export type ModalSlotName = keyof ReturnType<typeof modalTheme>
