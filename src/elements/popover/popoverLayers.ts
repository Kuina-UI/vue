const openPopoverKeys: symbol[] = []

export function registerOpenPopover(popoverKey: symbol) {
  if (!openPopoverKeys.includes(popoverKey)) openPopoverKeys.push(popoverKey)
}

export function unregisterOpenPopover(popoverKey: symbol) {
  const popoverIndex = openPopoverKeys.indexOf(popoverKey)

  if (popoverIndex !== -1) openPopoverKeys.splice(popoverIndex, 1)
}

export function isTopmostOpenPopover(popoverKey: symbol) {
  return openPopoverKeys.at(-1) === popoverKey
}

function findBodyLevelElement(pageNode: Node) {
  let currentNode: Node = pageNode

  while (currentNode.parentNode && currentNode.parentNode !== document.body) currentNode = currentNode.parentNode

  return currentNode.parentNode === document.body ? currentNode : undefined
}

/** Tell whether a node sits in a floating layer opened after the panel, like a nested popover, menu or select list. */
export function isInFloatingLayerAbove(panelElement: HTMLElement, pageNode: Node) {
  const panelLayer = findBodyLevelElement(panelElement)
  const nodeLayer = findBodyLevelElement(pageNode)

  if (!panelLayer || !nodeLayer || panelLayer === nodeLayer) return false

  return Boolean(panelLayer.compareDocumentPosition(nodeLayer) & Node.DOCUMENT_POSITION_FOLLOWING)
}
