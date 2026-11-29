import { tv, type VariantProps } from '../../shared/utils/tv'

export const dialogContentTheme = tv({
  slots: {
    header: 'flex shrink-0 items-start gap-3 px-5',
    headerText: 'flex min-w-0 flex-1 flex-col gap-1',
    title: 'text-lg/6 font-semibold',
    description: 'text-muted',
    actions: 'flex shrink-0 items-center gap-2',
    body: 'min-h-0 flex-1 overflow-y-auto px-5',
    footer: 'flex shrink-0 flex-wrap items-center justify-end gap-3 px-5',
    closeButton: 'absolute end-4',
  },
  variants: {
    dividers: {
      true: { header: 'py-4', body: 'py-4', footer: 'py-4' },
      false: { header: 'pt-5', body: 'pt-4', footer: 'pt-5 pb-5' },
    },
    hasBody: {
      true: '',
      false: '',
    },
    hasFooter: {
      true: '',
      false: '',
    },
    hasCloseButton: {
      true: { header: 'pe-14' },
    },
    followsHandle: {
      true: { closeButton: 'top-9' },
      false: { closeButton: 'top-4' },
    },
  },
  compoundVariants: [
    { dividers: false, hasBody: false, hasFooter: false, class: { header: 'pb-5' } },
    { dividers: true, hasBody: true, class: { header: 'border-b border-line', footer: 'border-t border-line' } },
    { dividers: true, hasBody: false, hasFooter: true, class: { header: 'border-b border-line' } },
    { dividers: false, hasFooter: false, class: { body: 'pb-5' } },
  ],
  defaultVariants: {
    dividers: false,
    hasBody: false,
    hasFooter: false,
    hasCloseButton: true,
    followsHandle: false,
  },
})

export type DialogContentThemeVariants = VariantProps<typeof dialogContentTheme>

export type DialogContentSlotName = keyof ReturnType<typeof dialogContentTheme>
