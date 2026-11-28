import { tv, type VariantProps } from '../../shared/utils/tv'

export const paginationTheme = tv({
  slots: {
    root: 'flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-sm md:justify-between',
    rowsPerPage: 'flex items-center gap-2',
    rowsPerPageLabel: '',
    controls: 'flex items-center gap-4 md:-me-3.25',
    pageField: 'flex items-center gap-2',
    pageInput: 'w-12 tabular-nums',
    pageCount: 'whitespace-nowrap',
  },
})

export type PaginationThemeVariants = VariantProps<typeof paginationTheme>

export type PaginationSlotName = keyof ReturnType<typeof paginationTheme>
