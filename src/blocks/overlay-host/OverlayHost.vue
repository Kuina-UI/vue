<script lang="ts">
import type { ToasterOptions } from '../../components/toast'

export interface OverlayHostProps {
  toaster?: ToasterOptions
}
</script>

<script setup lang="ts">
import { KToastRegion } from '../../components/toast'
import { type ShownOverlay, useOverlayHost } from '../../shared/composables/useOverlay'

defineProps<OverlayHostProps>()

const { shownOverlays, closeOverlay, removeOverlay } = useOverlayHost()

function followOpenState(shownOverlay: ShownOverlay, isNowOpen: boolean) {
  if (!isNowOpen) closeOverlay(shownOverlay)
}
</script>

<template>
  <component
    :is="shownOverlay.component"
    v-for="shownOverlay in shownOverlays"
    :key="shownOverlay.id"
    v-bind="shownOverlay.props"
    :open="shownOverlay.isOpen"
    @update:open="(isNowOpen: boolean) => followOpenState(shownOverlay, isNowOpen)"
    @close="(closeValue?: unknown) => closeOverlay(shownOverlay, closeValue)"
    @after-close="removeOverlay(shownOverlay)"
  />
  <KToastRegion v-bind="toaster" />
</template>
