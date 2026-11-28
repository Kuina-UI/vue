import { computed, nextTick, onBeforeUnmount, type Ref, shallowRef } from 'vue'
import { useShortcuts } from '../../shared/composables/useShortcuts'
import type { TableRowKey } from '../../shared/types/table'
import { createShortcutHandler } from '../../shared/utils/createShortcutHandler'

export interface RowReorderOptions<Row> {
  tableElement: Readonly<Ref<HTMLTableElement | null>>
  scrollerElement: Readonly<Ref<HTMLElement | null>>
  shownRows: () => Row[]
  findRowKey: (row: Row) => TableRowKey
  isEnabled: () => boolean
  moveRow: (movedRow: Row, targetShownIndex: number) => void
}

const dragStartDistance = 4
const autoScrollEdgeSize = 40
const autoScrollStep = 8

function findRowElements(tableElement: HTMLTableElement) {
  return [...tableElement.querySelectorAll<HTMLElement>(':scope > tbody > tr[data-row-key]')]
}

/** Move rows with a drag handle or the arrow keys, showing the dragged row at its new place while it moves. */
export function useRowReorder<Row>(reorderOptions: RowReorderOptions<Row>) {
  const draggedRowKey = shallowRef<TableRowKey>()
  const dragTargetIndex = shallowRef(0)
  let pressedRow: Row | undefined
  let dragStartPointerY = 0
  let lastPointerY = 0
  let autoScrollFrame: number | undefined
  let rowMovedFromKeys: Row | undefined

  const isDragging = computed(() => draggedRowKey.value !== undefined)

  function findDraggedRow(shownRows: Row[]) {
    return shownRows.find((row) => reorderOptions.findRowKey(row) === draggedRowKey.value)
  }

  const rowsInPreviewOrder = computed(() => {
    const shownRows = reorderOptions.shownRows()
    const draggedRow = findDraggedRow(shownRows)

    if (draggedRow === undefined) return shownRows

    const otherRows = shownRows.filter((row) => row !== draggedRow)

    return [...otherRows.slice(0, dragTargetIndex.value), draggedRow, ...otherRows.slice(dragTargetIndex.value)]
  })

  function findDragTargetIndex(pointerY: number) {
    const tableElement = reorderOptions.tableElement.value

    if (!tableElement) return dragTargetIndex.value

    const draggedRowKeyText = String(draggedRowKey.value)
    const otherRowKeyTexts = reorderOptions
      .shownRows()
      .map((row) => String(reorderOptions.findRowKey(row)))
      .filter((rowKeyText) => rowKeyText !== draggedRowKeyText)
    const otherRowElements = findRowElements(tableElement).filter(
      (rowElement) => rowElement.dataset.rowKey !== draggedRowKeyText,
    )
    const nextRowElement = otherRowElements.find((rowElement) => {
      const rowBox = rowElement.getBoundingClientRect()

      return rowBox.top + rowBox.height / 2 > pointerY
    })

    if (nextRowElement) return otherRowKeyTexts.indexOf(nextRowElement.dataset.rowKey ?? '')

    const lastRowElement = otherRowElements.at(-1)

    return lastRowElement ? otherRowKeyTexts.indexOf(lastRowElement.dataset.rowKey ?? '') + 1 : dragTargetIndex.value
  }

  function scrollNearEdges() {
    const scrollerElement = reorderOptions.scrollerElement.value

    if (scrollerElement && scrollerElement.scrollHeight > scrollerElement.clientHeight) {
      const scrollerBox = scrollerElement.getBoundingClientRect()

      if (lastPointerY < scrollerBox.top + autoScrollEdgeSize) scrollerElement.scrollTop -= autoScrollStep
      else if (lastPointerY > scrollerBox.bottom - autoScrollEdgeSize) scrollerElement.scrollTop += autoScrollStep

      dragTargetIndex.value = findDragTargetIndex(lastPointerY)
    }

    autoScrollFrame = requestAnimationFrame(scrollNearEdges)
  }

  function followPointer(pointerEvent: PointerEvent) {
    lastPointerY = pointerEvent.clientY

    if (!isDragging.value) {
      if (pressedRow === undefined || Math.abs(pointerEvent.clientY - dragStartPointerY) < dragStartDistance) return

      dragTargetIndex.value = reorderOptions.shownRows().indexOf(pressedRow)
      draggedRowKey.value = reorderOptions.findRowKey(pressedRow)
      autoScrollFrame = requestAnimationFrame(scrollNearEdges)
    }

    dragTargetIndex.value = findDragTargetIndex(pointerEvent.clientY)
  }

  function stopPointerDrag() {
    window.removeEventListener('pointermove', followPointer)
    window.removeEventListener('pointerup', dropDraggedRow)
    window.removeEventListener('pointercancel', stopPointerDrag)
    if (autoScrollFrame !== undefined) cancelAnimationFrame(autoScrollFrame)
    autoScrollFrame = undefined
    pressedRow = undefined
    draggedRowKey.value = undefined
  }

  function dropDraggedRow() {
    const droppedRow = isDragging.value ? pressedRow : undefined
    const targetIndex = dragTargetIndex.value

    stopPointerDrag()

    if (droppedRow !== undefined && reorderOptions.shownRows().indexOf(droppedRow) !== targetIndex) {
      reorderOptions.moveRow(droppedRow, targetIndex)
    }
  }

  function startPointerDrag(row: Row, pointerEvent: PointerEvent) {
    if (!reorderOptions.isEnabled() || pointerEvent.button !== 0) return

    stopPointerDrag()
    pressedRow = row
    dragStartPointerY = pointerEvent.clientY
    lastPointerY = pointerEvent.clientY
    window.addEventListener('pointermove', followPointer)
    window.addEventListener('pointerup', dropDraggedRow)
    window.addEventListener('pointercancel', stopPointerDrag)
  }

  function focusReorderHandle(rowKey: TableRowKey) {
    const tableElement = reorderOptions.tableElement.value

    if (!tableElement) return

    const rowElement = findRowElements(tableElement).find(
      (candidateRowElement) => candidateRowElement.dataset.rowKey === String(rowKey),
    )

    rowElement?.querySelector<HTMLElement>('[data-reorder-handle]')?.focus()
  }

  function moveRowFromKeysTo(targetIndex: number) {
    const movedRow = rowMovedFromKeys
    const shownRows = reorderOptions.shownRows()
    const fromIndex = movedRow === undefined ? -1 : shownRows.indexOf(movedRow)
    const clampedTargetIndex = Math.min(Math.max(targetIndex, 0), shownRows.length - 1)

    if (movedRow === undefined || fromIndex === -1 || clampedTargetIndex === fromIndex) return

    reorderOptions.moveRow(movedRow, clampedTargetIndex)
    void nextTick(() => focusReorderHandle(reorderOptions.findRowKey(movedRow)))
  }

  function moveRowFromKeysBy(indexOffset: number) {
    const movedRow = rowMovedFromKeys

    if (movedRow !== undefined) moveRowFromKeysTo(reorderOptions.shownRows().indexOf(movedRow) + indexOffset)
  }

  const moveRowFromShortcuts = createShortcutHandler({
    arrowup: () => moveRowFromKeysBy(-1),
    arrowdown: () => moveRowFromKeysBy(1),
    home: () => moveRowFromKeysTo(0),
    end: () => moveRowFromKeysTo(reorderOptions.shownRows().length - 1),
  })

  function moveRowFromKeys(row: Row, keyboardEvent: KeyboardEvent) {
    if (!reorderOptions.isEnabled() || isDragging.value) return

    rowMovedFromKeys = row
    moveRowFromShortcuts(keyboardEvent)
  }

  useShortcuts({ escape: { handler: stopPointerDrag, allowInEditable: true } }, { enabled: isDragging })

  onBeforeUnmount(stopPointerDrag)

  return { draggedRowKey, isDragging, rowsInPreviewOrder, startPointerDrag, moveRowFromKeys }
}
