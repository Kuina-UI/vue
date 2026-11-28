import { type Component, type FunctionalComponent, h, shallowRef } from 'vue'

const loadedTooltip = shallowRef<Component>()
let tooltipLoading: Promise<void> | undefined

/** Load the tooltip the first time a table shows a column hint or a cut text, so other tables leave it out. */
export function loadTableTooltip() {
  tooltipLoading ??= import('../../elements/tooltip').then((tooltipModule) => {
    loadedTooltip.value = tooltipModule.KTooltip
  })

  return tooltipLoading
}

/** Wrap the content in a tooltip once the tooltip has loaded, and show the content alone until then. */
export const TableTooltip: FunctionalComponent<Record<string, unknown>> = (tooltipAttributes, { slots }) => {
  if (loadedTooltip.value) return h(loadedTooltip.value, tooltipAttributes, slots)

  return slots.default?.() ?? String(tooltipAttributes.label ?? '')
}
