import { computed, type CSSProperties, onBeforeUnmount, onMounted, onUpdated, type Ref, shallowRef } from 'vue'
import type { TableColumnPinning } from '../../shared/types/table'

export interface PinnedColumnPlacement {
  key: string
  pinned?: TableColumnPinning
}

function findRowCells(tableRow: Element) {
  return [...tableRow.children].filter((rowChild) => rowChild.matches('td, th'))
}

function findCompleteRow(tableElement: HTMLTableElement, columnCount: number) {
  const tableRows = ['tbody', 'tfoot', 'thead'].flatMap((tableSection) => [
    ...tableElement.querySelectorAll(`:scope > ${tableSection} > tr`),
  ])

  return tableRows.find((tableRow) => {
    const rowCells = findRowCells(tableRow)

    return rowCells.length === columnCount && rowCells.every((rowCell) => !rowCell.hasAttribute('colspan'))
  })
}

/** Measure where each pinned column sticks, so the columns pinned on one side sit next to each other. */
export function usePinnedColumnOffsets(
  tableElement: Readonly<Ref<HTMLTableElement | null>>,
  columnPlacements: () => PinnedColumnPlacement[],
) {
  const pinnedColumnOffsets = shallowRef<Record<string, number>>({})
  let cellResizeObserver: ResizeObserver | undefined
  let observedRow: Element | undefined

  function hasSeveralPinnedColumnsOnOneSide() {
    const pinnings = columnPlacements().map((columnPlacement) => columnPlacement.pinned)

    return (
      pinnings.filter((pinning) => pinning === 'start').length > 1 ||
      pinnings.filter((pinning) => pinning === 'end').length > 1
    )
  }

  function observeRowCells(measuredRow: Element) {
    if (!cellResizeObserver || measuredRow === observedRow) return

    cellResizeObserver.disconnect()
    for (const rowCell of findRowCells(measuredRow)) cellResizeObserver.observe(rowCell)
    observedRow = measuredRow
  }

  function updatePinnedColumnOffsets(nextOffsets: Record<string, number>) {
    if (JSON.stringify(nextOffsets) !== JSON.stringify(pinnedColumnOffsets.value))
      pinnedColumnOffsets.value = nextOffsets
  }

  function measurePinnedColumnOffsets() {
    const placements = columnPlacements()

    if (!tableElement.value || !hasSeveralPinnedColumnsOnOneSide()) {
      updatePinnedColumnOffsets({})
      return
    }

    const measuredRow = findCompleteRow(tableElement.value, placements.length)

    if (!measuredRow) return

    const cellWidths = findRowCells(measuredRow).map((rowCell) => rowCell.getBoundingClientRect().width)
    const nextOffsets: Record<string, number> = {}
    let startOffset = 0
    let endOffset = 0

    placements.forEach((columnPlacement, columnIndex) => {
      if (columnPlacement.pinned !== 'start') return

      nextOffsets[columnPlacement.key] = startOffset
      startOffset += cellWidths[columnIndex] ?? 0
    })

    for (let columnIndex = placements.length - 1; columnIndex >= 0; columnIndex--) {
      const columnPlacement = placements[columnIndex]

      if (columnPlacement?.pinned !== 'end') continue

      nextOffsets[columnPlacement.key] = endOffset
      endOffset += cellWidths[columnIndex] ?? 0
    }

    updatePinnedColumnOffsets(nextOffsets)
    observeRowCells(measuredRow)
  }

  onMounted(() => {
    if (typeof ResizeObserver !== 'undefined') cellResizeObserver = new ResizeObserver(measurePinnedColumnOffsets)

    measurePinnedColumnOffsets()
  })

  onUpdated(measurePinnedColumnOffsets)

  onBeforeUnmount(() => {
    cellResizeObserver?.disconnect()
  })

  const pinnedColumnStyles = computed(() => {
    const stylesByColumnKey: Record<string, CSSProperties> = {}

    for (const columnPlacement of columnPlacements()) {
      const pinnedOffset = pinnedColumnOffsets.value[columnPlacement.key]

      if (!pinnedOffset) continue

      stylesByColumnKey[columnPlacement.key] =
        columnPlacement.pinned === 'end'
          ? { insetInlineEnd: `${pinnedOffset}px` }
          : { insetInlineStart: `${pinnedOffset}px` }
    }

    return stylesByColumnKey
  })

  return { pinnedColumnStyles }
}
