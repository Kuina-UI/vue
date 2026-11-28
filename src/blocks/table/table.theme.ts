import { tv, type VariantProps } from '../../shared/utils/tv'

const strongDividerColor = 'light:border-stone-950/15 dark:border-white/20'

const stackedRowClasses = 'max-sm:block max-sm:border-b max-sm:border-b-line max-sm:py-2 max-sm:last:border-b-0'

const stackedCellClasses = [
  'max-sm:flex max-sm:justify-between max-sm:gap-4 max-sm:border-e-0 max-sm:border-b-0 max-sm:py-1 max-sm:pe-0 max-sm:ps-0',
  'max-sm:text-end max-sm:whitespace-normal max-sm:before:text-start max-sm:before:text-muted',
  'max-sm:before:content-[attr(data-label)]',
]

function createEdgeSpacingCompounds(edgeSpacing: 'flush' | 'inset' | 'card', startPadding: string, endPadding: string) {
  return [
    {
      edgeSpacing,
      isFirstColumn: true,
      class: {
        headerCell: startPadding,
        cell: startPadding,
        footerCell: startPadding,
        skeletonCell: startPadding,
        emptyCell: startPadding,
        loadingMoreCell: startPadding,
      },
    },
    {
      edgeSpacing,
      isLastColumn: true,
      class: {
        headerCell: endPadding,
        cell: endPadding,
        footerCell: endPadding,
        skeletonCell: endPadding,
        emptyCell: endPadding,
        loadingMoreCell: endPadding,
      },
    },
  ] as const
}

export const tableTheme = tv({
  slots: {
    root: 'min-w-0',
    scroller: 'relative overflow-auto',
    table:
      'w-full border-separate border-spacing-0 text-sm leading-6 [&>tbody:last-of-type>tr:last-child>*]:border-b-0',
    caption: '',
    header: '',
    headerCell: 'leading-5 font-semibold whitespace-nowrap',
    sortButton:
      'group/table-sort inline-flex cursor-pointer items-center gap-1 rounded-sm font-semibold outline-primary focus-visible:outline-2 focus-visible:outline-offset-2',
    sortIcon: 'size-3.5 shrink-0',
    sortPriority: '-ms-0.5 text-[11px] leading-none font-medium text-muted tabular-nums',
    body: 'transition-opacity',
    row: 'group/table-row transition-colors',
    cell: '',
    cellText: 'inline-block truncate align-middle',
    booleanIcon: 'inline-block size-4 align-[-3px]',
    lineNumber: 'text-muted',
    reorderHandle: 'cursor-grab touch-none',
    treeCell: 'flex items-center gap-1',
    treeSpacer: 'size-5.5 shrink-0',
    groupHeaderCell: 'font-semibold',
    groupHeader: 'flex items-center gap-1',
    groupCount: 'font-normal text-muted',
    groupTotalCell: 'font-semibold whitespace-nowrap tabular-nums',
    detailsCell: 'pt-0 pb-4',
    footer: '',
    footerRow: '',
    footerCell: 'font-semibold whitespace-nowrap tabular-nums',
    emptyCell: 'py-8 text-center text-muted',
    loadingMoreCell: 'py-3',
    loadingMore: 'flex items-center justify-center gap-2 text-muted',
    spacerCell: 'p-0',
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
      sm: { headerCell: 'py-1.5', cell: 'py-1.5', footerCell: 'py-1.5', skeletonCell: 'py-1.5' },
      md: { headerCell: 'py-2', cell: 'py-2.5', footerCell: 'py-2.5', skeletonCell: 'py-2.5' },
      lg: { headerCell: 'py-2.5', cell: 'py-3.5', footerCell: 'py-3.5', skeletonCell: 'py-3.5' },
    },
    dividers: {
      rows: {
        headerCell: ['border-b', strongDividerColor],
        cell: 'border-b border-b-line',
        footerCell: ['border-t', strongDividerColor],
        skeletonCell: 'border-b border-b-line',
      },
      header: {
        headerCell: ['border-b', strongDividerColor],
        footerCell: ['border-t', strongDividerColor],
      },
      none: '',
      grid: {
        headerCell: ['border-b', strongDividerColor],
        cell: 'border-b border-b-line',
        footerCell: ['border-t', strongDividerColor],
        skeletonCell: 'border-b border-b-line',
      },
    },
    edgeSpacing: {
      flush: '',
      inset: '',
      card: '',
    },
    surface: {
      widget: '',
      canvas: '',
    },
    responsive: {
      scroll: '',
      stack: {
        table: 'max-sm:block',
        header: 'max-sm:sr-only',
        body: 'max-sm:block',
        footer: 'max-sm:block',
        row: stackedRowClasses,
        footerRow: stackedRowClasses,
        cell: stackedCellClasses,
        footerCell: stackedCellClasses,
      },
    },
    stickyHeader: {
      true: { headerCell: 'sticky top-0 z-2' },
    },
    stickyFooter: {
      true: { footerCell: 'sticky bottom-0 z-2' },
    },
    pinned: {
      start: { headerCell: 'sticky start-0 z-1', cell: 'sticky start-0 z-1', footerCell: 'sticky start-0 z-1' },
      end: { headerCell: 'sticky end-0 z-1', cell: 'sticky end-0 z-1', footerCell: 'sticky end-0 z-1' },
    },
    isPinnedEdge: {
      true: '',
    },
    isOpaque: {
      true: '',
    },
    isMerged: {
      true: { cell: 'align-top' },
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
    isHighlighted: {
      true: { row: 'light:bg-stone-950/4 dark:bg-stone-200/6' },
    },
    isDragging: {
      true: { table: 'cursor-grabbing select-none' },
    },
    isFirstColumn: {
      true: '',
      false: { headerCell: 'ps-2', cell: 'ps-2', footerCell: 'ps-2', skeletonCell: 'ps-2' },
    },
    isLastColumn: {
      true: '',
      false: { headerCell: 'pe-2', cell: 'pe-2', footerCell: 'pe-2', skeletonCell: 'pe-2' },
    },
    isControlColumn: {
      true: { headerCell: 'w-px', cell: 'w-px' },
    },
    align: {
      start: {
        headerCell: 'text-start',
        cell: 'text-start',
        footerCell: 'text-start',
        skeletonContent: 'justify-start',
      },
      center: {
        headerCell: 'text-center',
        cell: 'text-center',
        footerCell: 'text-center',
        skeletonContent: 'justify-center',
      },
      end: {
        headerCell: 'text-end',
        cell: 'text-end',
        footerCell: 'text-end',
        skeletonContent: 'justify-end',
        sortButton: 'flex-row-reverse',
      },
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
    rowTint: {
      none: '',
      selected: '',
      success: '',
      warning: '',
      danger: '',
      info: '',
      highlighted: '',
    },
  },
  compoundVariants: [
    {
      dividers: 'grid',
      isLastColumn: false,
      class: {
        headerCell: 'border-e border-e-line',
        cell: 'border-e border-e-line',
        footerCell: 'border-e border-e-line',
      },
    },
    { isMerged: true, isLastColumn: false, class: { cell: 'border-e border-e-line' } },
    { stickyHeader: true, pinned: ['start', 'end'], class: { headerCell: 'z-3' } },
    { stickyFooter: true, pinned: ['start', 'end'], class: { footerCell: 'z-3' } },
    {
      pinned: 'start',
      isPinnedEdge: true,
      class: {
        headerCell: 'border-e border-e-line',
        cell: 'border-e border-e-line',
        footerCell: 'border-e border-e-line',
      },
    },
    {
      pinned: 'end',
      isPinnedEdge: true,
      class: {
        headerCell: 'border-s border-s-line',
        cell: 'border-s border-s-line',
        footerCell: 'border-s border-s-line',
      },
    },
    {
      isOpaque: true,
      surface: 'widget',
      class: { headerCell: 'bg-widget', cell: 'bg-widget', footerCell: 'bg-widget' },
    },
    {
      isOpaque: true,
      surface: 'canvas',
      class: { headerCell: 'bg-canvas', cell: 'bg-canvas', footerCell: 'bg-canvas' },
    },
    { responsive: 'stack', variant: 'card', class: { row: 'max-sm:px-4', footerRow: 'max-sm:px-4' } },
    { isOpaque: true, class: { cell: 'inset-ring-[100vmax] inset-ring-transparent transition-shadow' } },
    {
      isOpaque: true,
      rowTint: 'none',
      striped: true,
      class: {
        cell: 'light:group-even/table-row:inset-ring-stone-950/3 dark:group-even/table-row:inset-ring-stone-200/4',
      },
    },
    {
      isOpaque: true,
      rowTint: 'none',
      hoverable: true,
      class: {
        cell: 'light:group-hover/table-row:inset-ring-stone-950/4 dark:group-hover/table-row:inset-ring-stone-200/6',
      },
    },
    {
      isOpaque: true,
      rowTint: 'selected',
      class: { cell: 'light:inset-ring-stone-950/5 dark:inset-ring-stone-200/8' },
    },
    {
      isOpaque: true,
      rowTint: 'success',
      class: { cell: 'light:inset-ring-green-500/8 dark:inset-ring-green-400/10' },
    },
    {
      isOpaque: true,
      rowTint: 'warning',
      class: { cell: 'light:inset-ring-orange-500/8 dark:inset-ring-orange-400/10' },
    },
    { isOpaque: true, rowTint: 'danger', class: { cell: 'light:inset-ring-red-500/8 dark:inset-ring-red-400/10' } },
    { isOpaque: true, rowTint: 'info', class: { cell: 'light:inset-ring-blue-500/8 dark:inset-ring-blue-400/10' } },
    {
      isOpaque: true,
      rowTint: 'highlighted',
      class: { cell: 'light:inset-ring-stone-950/4 dark:inset-ring-stone-200/6' },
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
    surface: 'widget',
    responsive: 'scroll',
    stickyHeader: false,
    stickyFooter: false,
    isPinnedEdge: false,
    isOpaque: false,
    isMerged: false,
    hasFixedRowHeight: false,
    showsCaption: false,
    hidesHeader: false,
    isLoading: false,
    striped: false,
    hoverable: false,
    isSelected: false,
    isHighlighted: false,
    isDragging: false,
    isFirstColumn: false,
    isLastColumn: false,
    isControlColumn: false,
    align: 'start',
    wraps: false,
    usesTabularNumbers: false,
    isSorted: false,
    isTruthy: true,
    isFollowedByDetails: false,
    rowTint: 'none',
  },
})

export type TableThemeVariants = VariantProps<typeof tableTheme>

export type TableSlotName = keyof ReturnType<typeof tableTheme>
