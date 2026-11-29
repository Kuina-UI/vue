import { tv, type VariantProps } from '../../shared/utils/tv'

export const dialogTheme = tv({
  slots: {
    layer: 'fixed inset-0 z-50',
    overlay: 'absolute inset-0 light:bg-black/30 dark:bg-black/50',
    overlayEntering: 'transition-opacity duration-200 ease-out motion-reduce:transition-none',
    overlayLeaving: 'transition-opacity duration-150 ease-in motion-reduce:transition-none',
    overlayHidden: 'opacity-0',
    panel: 'absolute flex flex-col overflow-hidden text-start outline-none',
    panelEntering: 'transition duration-200 ease-[cubic-bezier(0.19,1,0.22,1)] motion-reduce:transition-none',
    panelLeaving: 'transition duration-150 ease-in motion-reduce:transition-none',
    panelHidden: '',
  },
  variants: {
    closing: {
      true: { layer: 'pointer-events-none' },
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
  defaultVariants: {
    closing: false,
    translucent: false,
    shaking: false,
  },
})

export type DialogThemeVariants = VariantProps<typeof dialogTheme>

export type DialogSlotName = keyof ReturnType<typeof dialogTheme>
