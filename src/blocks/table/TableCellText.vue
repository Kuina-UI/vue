<script setup lang="ts">
import { shallowRef } from 'vue'
import { TableTooltip } from './TableTooltip'

defineProps<{
  text: string
  maxWidth: string
  textClass: string
}>()

const isTextCut = shallowRef(false)

function measureWhetherTextIsCut(pointerEvent: PointerEvent) {
  const textElement = pointerEvent.currentTarget

  if (textElement instanceof HTMLElement) isTextCut.value = textElement.scrollWidth > textElement.clientWidth
}
</script>

<template>
  <TableTooltip :content="isTextCut ? text : undefined" align="start">
    <span :class="textClass" :style="{ maxWidth }" @pointerenter="measureWhetherTextIsCut">
      <bdi>{{ text }}</bdi>
    </span>
  </TableTooltip>
</template>
