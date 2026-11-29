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
import KModal from './Modal.vue'

withDefaults(defineProps<ConfirmOptions>(), {
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel',
})

const emit = defineEmits<{
  close: [isConfirmed: boolean]
}>()
</script>

<template>
  <KModal :title="title" :description="description" size="sm" alert translucent>
    <template #footer>
      <KButton :label="cancelLabel" variant="soft" color="gray" autofocus @click="emit('close', false)" />
      <KButton
        :label="confirmLabel"
        :variant="destructive ? 'soft' : 'solid'"
        :color="destructive ? 'danger' : 'neutral'"
        @click="emit('close', true)"
      />
    </template>
  </KModal>
</template>
