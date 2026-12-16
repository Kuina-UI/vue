<script lang="ts">
import type { Component } from 'vue'

export interface ConfirmOptions {
  title: string
  description?: string
  icon?: Component
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
}
</script>

<script setup lang="ts">
import { KAvatar } from '../../elements/avatar'
import { KButton } from '../../elements/button'
import { useKuinaLabel } from '../../shared/composables/useKuinaLabel'
import KModal from './Modal.vue'

const props = defineProps<ConfirmOptions>()

const emit = defineEmits<{
  close: [isConfirmed: boolean]
}>()

const resolvedConfirmLabel = useKuinaLabel('dialog.confirm', () => props.confirmLabel)
const resolvedCancelLabel = useKuinaLabel('dialog.cancel', () => props.cancelLabel)
</script>

<template>
  <KModal
    :title="title"
    :description="description"
    size="sm"
    alert
    :close="false"
    :ui="{
      headerText: icon ? 'gap-4' : 'gap-2',
      description: 'text-sm',
      footer: 'gap-2 *:flex-[1_1_calc(50%-0.25rem)]',
    }"
  >
    <template #title>
      <span class="flex items-center gap-3">
        <KAvatar v-if="icon" :icon="icon" size="xl" :pill="false" />
        <span class="min-w-0">{{ title }}</span>
      </span>
    </template>

    <template #footer>
      <KButton
        :label="resolvedCancelLabel"
        variant="outline"
        color="neutral"
        size="lg"
        :ui="{ base: 'light:bg-stone-950/8 dark:bg-stone-200/16' }"
        autofocus
        @click="emit('close', false)"
      />
      <KButton
        :label="resolvedConfirmLabel"
        variant="solid"
        :color="destructive ? 'danger' : 'neutral'"
        size="lg"
        @click="emit('close', true)"
      />
    </template>
  </KModal>
</template>
