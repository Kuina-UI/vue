<script lang="ts">
export interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
}
</script>

<script setup lang="ts">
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
  <KModal :title="title" :description="description" size="sm" alert translucent>
    <template #footer>
      <KButton :label="resolvedCancelLabel" variant="soft" color="gray" autofocus @click="emit('close', false)" />
      <KButton
        :label="resolvedConfirmLabel"
        :variant="destructive ? 'soft' : 'solid'"
        :color="destructive ? 'danger' : 'neutral'"
        @click="emit('close', true)"
      />
    </template>
  </KModal>
</template>
