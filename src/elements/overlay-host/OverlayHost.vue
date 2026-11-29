<script setup lang="ts">
import { type ShownOverlay, useOverlayHost } from '../../shared/composables/useOverlay'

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
</template>
