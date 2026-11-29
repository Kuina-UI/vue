import { tv, type VariantProps } from '../../shared/utils/tv'

export const popoverTheme = tv({
  slots: {
    base: 'z-60 max-h-[calc(100vh-40px)] overflow-auto rounded-xl border border-line text-start text-sm font-normal shadow-lg outline-none',
  },
  variants: {
    translucent: {
      true: {
        base: 'bg-linear-to-t backdrop-blur-[16px] light:from-stone-50/50 light:to-stone-50 dark:from-stone-600/25 dark:to-stone-600/49',
      },
      false: { base: 'bg-widget' },
    },
    shaking: {
      true: { base: 'shake' },
    },
  },
  defaultVariants: {
    translucent: false,
    shaking: false,
  },
})

export type PopoverThemeVariants = VariantProps<typeof popoverTheme>

export type PopoverSlotName = keyof ReturnType<typeof popoverTheme>
