import { tv, type VariantProps } from '../../shared/utils/tv'

const strongDividerColor = 'light:border-stone-950/15 dark:border-white/20'

function createEdgeSpacingCompounds(edgeSpacing: 'flush' | 'inset' | 'card', startPadding: string, endPadding: string) {
  return [
    {
      edgeSpacing,
      isFirstColumn: true,
      class: { headerCell: startPadding, cell: startPadding, skeletonCell: startPadding, emptyCell: startPadding },
    },
    {
      edgeSpacing,
      isLastColumn: true,
      class: { headerCell: endPadding, cell: endPadding, skeletonCell: endPadding, emptyCell: endPadding },
    },
  ] as const
}

export const tableTheme = tv({
  slots: {
    root: 'min-w-0',
    scroller: 'relative overflow-auto',
    table: 'w-full border-separate border-spacing-0 text-sm leading-6 [&>tbody:last-of-type>tr:last-child>*]:border-b-0',
    caption: '',
    header: '',
    headerCell: 'leading-5 font-semibold whitespace-nowrap',
    sortButton:
      'group/table-sort inline-flex cursor-pointer items-center gap-1 rounded-sm font-semibold outline-primary focus-visible:outline-2 focus-visible:outline-offset-2',
    sortIcon: 'size-3.5 shrink-0',
    sortPriority: '-ms-0.5 text-[11px] leading-none font-medium text-muted tabular-nums',
    body: 'transition-opacity',
    row: 'transition-colors',
    cell: '',
    cellText: 'inline-block truncate align-middle',
    booleanIcon: 'inline-block size-4 align-[-3px]',
    treeCell: 'flex items-center gap-1',
    treeSpacer: 'size-5.5 shrink-0',
    groupHeaderCell: 'font-semibold',
    groupHeader: 'flex items-center gap-1',
    groupCount: 'font-normal text-muted',
    groupTotalCell: 'font-semibold whitespace-nowrap tabular-nums',
    detailsCell: 'pt-0 pb-4',
    emptyCell: 'py-8 text-center text-muted',
    skeletonCell: '',
    skeletonContent: 'flex h-6 items-center',
    skeletonBar: 'h-2.5 animate-pulse rounded-full light:bg-stone-950/8 dark:bg-stone-200/10',
    skeletonCheckbox: 'size-4.5 animate-pulse rounded-sm light:bg-stone-950/8 dark:bg-stone-200/10',
    loadingOverlay: 'absolute inset-0 flex items-center justify-center',
    loadingIndicator: 'text-2xl',
  },
  variants: {
    variant: {
      plain: '',
      card: { scroller: 'rounded-2xl border border-line bg-widget' },
    },
    size: {
      sm: { headerCell: 'py-1.5', cell: 'py-1.5', skeletonCell: 'py-1.5' },
      md: { headerCell: 'py-2', cell: 'py-2.5', skeletonCell: 'py-2.5' },
      lg: { headerCell: 'py-2.5', cell: 'py-3.5', skeletonCell: 'py-3.5' },
    },
    dividers: {
      rows: {
        headerCell: ['border-b', strongDividerColor],
        cell: 'border-b border-b-line',
        skeletonCell: 'border-b border-b-line',
      },
      header: { headerCell: ['border-b', strongDividerColor] },
      none: '',
      grid: {
        headerCell: ['border-b', strongDividerColor],
        cell: 'border-b border-b-line',
        skeletonCell: 'border-b border-b-line',
      },
    },
    edgeSpacing: {
      flush: '',
      inset: '',
      card: '',
    },
    hasFixedRowHeight: {
      true: { cell: 'py-0' },
    },
    showsCaption: {
      true: { caption: 'caption-bottom pt-3 text-start text-sm text-muted' },
      false: { caption: 'sr-only' },
    },
    hidesHeader: {
      true: { header: 'sr-only' },
    },
    isLoading: {
      true: { body: 'opacity-50' },
    },
    striped: {
      true: { row: 'light:even:bg-stone-950/3 dark:even:bg-stone-200/4' },
    },
    hoverable: {
      true: { row: 'light:hover:bg-stone-950/4 dark:hover:bg-stone-200/6' },
    },
    rowColor: {
      success: { row: 'light:bg-green-500/8 dark:bg-green-400/10' },
      warning: { row: 'light:bg-orange-500/8 dark:bg-orange-400/10' },
      danger: { row: 'light:bg-red-500/8 dark:bg-red-400/10' },
      info: { row: 'light:bg-blue-500/8 dark:bg-blue-400/10' },
    },
    isSelected: {
      true: { row: 'light:bg-stone-950/5 dark:bg-stone-200/8' },
    },
    isFirstColumn: {
      true: '',
      false: { headerCell: 'ps-2', cell: 'ps-2', skeletonCell: 'ps-2' },
    },
    isLastColumn: {
      true: '',
      false: { headerCell: 'pe-2', cell: 'pe-2', skeletonCell: 'pe-2' },
    },
    isControlColumn: {
      true: { headerCell: 'w-px', cell: 'w-px' },
    },
    align: {
      start: { headerCell: 'text-start', cell: 'text-start', skeletonContent: 'justify-start' },
      center: { headerCell: 'text-center', cell: 'text-center', skeletonContent: 'justify-center' },
      end: { headerCell: 'text-end', cell: 'text-end', skeletonContent: 'justify-end', sortButton: 'flex-row-reverse' },
    },
    wraps: {
      true: { cell: 'whitespace-normal' },
      false: { cell: 'whitespace-nowrap' },
    },
    usesTabularNumbers: {
      true: { cell: 'tabular-nums' },
    },
    isSorted: {
      false: {
        sortIcon:
          'text-muted opacity-0 transition-opacity group-hover/table-sort:opacity-100 group-focus-visible/table-sort:opacity-100',
      },
    },
    isTruthy: {
      false: { booleanIcon: 'text-muted' },
    },
    isFollowedByDetails: {
      true: { cell: 'border-b-0' },
    },
  },
  compoundVariants: [
    {
      dividers: 'grid',
      isLastColumn: false,
      class: { headerCell: 'border-e border-e-line', cell: 'border-e border-e-line' },
    },
    ...createEdgeSpacingCompounds('inset', 'ps-3', 'pe-3'),
    ...createEdgeSpacingCompounds('card', 'ps-4', 'pe-4'),
    ...createEdgeSpacingCompounds('flush', 'ps-0', 'pe-0'),
    { showsCaption: true, variant: 'card', class: { caption: 'px-4 pb-3' } },
  ],
  defaultVariants: {
    variant: 'plain',
    size: 'md',
    dividers: 'rows',
    edgeSpacing: 'flush',
    hasFixedRowHeight: false,
    showsCaption: false,
    hidesHeader: false,
    isLoading: false,
    striped: false,
    hoverable: false,
    isSelected: false,
    isFirstColumn: false,
    isLastColumn: false,
    isControlColumn: false,
    align: 'start',
    wraps: false,
    usesTabularNumbers: false,
    isSorted: false,
    isTruthy: true,
    isFollowedByDetails: false,
  },
})

export type TableThemeVariants = VariantProps<typeof tableTheme>

export type TableSlotName = keyof ReturnType<typeof tableTheme>
